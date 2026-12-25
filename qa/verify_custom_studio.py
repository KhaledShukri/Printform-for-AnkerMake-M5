"""Exercise customization and real downloads in isolated headless Chrome."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
import struct
from threading import Thread
from zipfile import ZipFile

from PIL import Image, ImageDraw
from playwright.sync_api import expect, sync_playwright


def verify(page):
    def control(name):
        return page.locator(f'#custom-{name}')

    def generate():
        page.locator('[data-custom=generate]').click()

    def select_file(name, mime, data):
        control('file').set_input_files({'name': name, 'mimeType': mime, 'buffer': data})

    def verify_download(dimensions, button):
        expect(control('dimensions')).to_contain_text(dimensions)
        expect(control(button)).to_be_disabled()
        control('approve').click()
        with page.expect_download() as download:
            control(button).click()
        data = download.value.path().read_bytes()
        if button == 'stl':
            assert struct.unpack_from('<I', data, 80)[0] * 50 + 84 == len(data)
        else:
            with ZipFile(BytesIO(data)) as package:
                xml = package.read('3D/3dmodel.model').lower()
                assert b'#3268f2' in xml and b'#ffffff' in xml

    page.locator('#enter-studio').click()
    page.locator('#studio-workspace').wait_for(state='visible', timeout=45000)
    page.locator('#mode-detailed').click()
    page.locator('#custom-studio summary').click(timeout=45000)
    control('text').fill('خالد')
    generate()
    verify_download('65.00 × 28.00 × 4.00', 'color')
    expect(control('print')).to_be_enabled()
    expect(control('print-preview')).to_be_enabled()
    control('print-preview').click()
    expect(page.locator('#preview-page-size')).to_contain_text('65.00')
    expect(page.locator('#preview-page-print')).to_be_visible()
    page.locator('#preview-page-back').click()
    control('placement').select_option('right')
    expect(control('result')).to_be_hidden()

    svg = b'<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0 L40 0 L40 30 L15 35 L0 25 Z"/></svg>'
    select_file('logo.svg', 'image/svg+xml', svg)
    generate()
    verify_download('65.00 × 28.00 × 4.00', 'stl')

    control('kind').select_option('plate')
    control('text').fill('DESK A')
    control('finish').select_option('engraved')
    generate()
    verify_download('65.00 × 28.00 × 3.00', 'stl')

    control('kind').select_option('cutter')
    select_file('outline.svg', 'image/svg+xml', svg)
    generate()
    verify_download('12.00 mm', 'stl')
    raster = Image.new('RGB', (60, 45), 'white')
    ImageDraw.Draw(raster).polygon([(5, 5), (45, 5), (52, 32), (15, 40), (5, 30)], fill='black')
    png = BytesIO()
    raster.save(png, format='PNG')
    select_file('shape.png', 'image/png', png.getvalue())
    generate()
    verify_download('12.00 mm', 'stl')

    select_file('bad.svg', 'image/svg+xml',
                b'<svg xmlns="http://www.w3.org/2000/svg"><image href="https://example.com/x"/></svg>')
    generate()
    expect(page.locator('#custom-studio > [role=status]')).to_contain_text('Check dimensions')
    expect(control('result')).to_be_hidden()
    for width in (390, 320):
        page.set_viewport_size({'width': width, 'height': 900})
        sizes = page.locator('#custom-studio').evaluate('e=>[e.scrollWidth,e.clientWidth]')
        assert sizes[0] <= sizes[1] + 1, sizes
    page.locator('#language').click()
    expect(page.locator('#custom-studio summary')).to_have_text('أدوات التخصيص')


if __name__ == '__main__':
    dist = Path(__file__).resolve().parents[1] / 'dist'
    ThreadingHTTPServer.request_queue_size = 128  # Windows default backlog (5) refuses parallel page requests
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=dist)) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        base = f'http://127.0.0.1:{server.server_port}/'
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(channel='chrome', headless=True,
                                                 args=['--enable-unsafe-swiftshader', '--use-angle=swiftshader'])
            page = browser.new_page(viewport={'width': 390, 'height': 900})
            errors, external = [], []
            page.on('pageerror', lambda error: errors.append(str(error)))

            def route_request(route):
                if route.request.url.startswith(base) and route.request.method == 'GET':
                    route.continue_()
                else:
                    external.append(route.request.url)
                    route.abort()

            page.route('**/*', route_request)
            page.goto(base)
            verify(page)
            assert not errors, errors
            assert not external, external
            print('PASS Arabic color 3MF, SVG logo, approval reset, engraved plate, SVG and PNG cutters, SVG guard, mobile layout')
            browser.close()
        server.shutdown()
