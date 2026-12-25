"""Isolated CPU tests: no model download, GPU, upload or printer operation."""
import asyncio
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from PIL import Image
from service import gpu_supported, pick_device, validate_image, LocalOriginGuard, allow_printform_origins


class ServiceTests(unittest.TestCase):
    def test_gpu_detection(self):
        for available, size, expected in [(False, 0, False), (True, 4, False), (True, 8, True)]:
            torch = SimpleNamespace(cuda=SimpleNamespace(is_available=lambda: available, get_device_properties=lambda _: SimpleNamespace(total_memory=size*1024**3)))
            self.assertEqual(gpu_supported(torch), expected)

    def test_device_choice(self):
        def fake(cuda_gb, mps):
            return SimpleNamespace(cuda=SimpleNamespace(is_available=lambda: cuda_gb > 0, get_device_properties=lambda _: SimpleNamespace(total_memory=cuda_gb*1024**3)),
                                   backends=SimpleNamespace(mps=SimpleNamespace(is_available=lambda: mps)))
        self.assertEqual(pick_device(fake(8, False)), 'cuda:0')
        self.assertEqual(pick_device(fake(0, True)), 'mps')
        self.assertIsNone(pick_device(fake(4, False)))

    def test_image_validation(self):
        with tempfile.TemporaryDirectory() as directory:
            image = Path(directory)/'test.png'
            Image.new('RGB',(16,16),'white').save(image)
            self.assertEqual(validate_image(image,Image).size,(16,16))
            image.write_bytes(b'not an image')
            with self.assertRaises(Exception):validate_image(image,Image)

    def test_origin_guard(self):
        async def run(host,origin,method):
            messages=[]
            async def app(scope,receive,send):
                await send({'type':'http.response.start','status':200})
            async def send(message):messages.append(message)
            headers=[(b'host',host)]
            if origin:headers.append((b'origin',origin))
            await LocalOriginGuard(app)({'type':'http','method':method,'headers':headers},None,send)
            return messages[0]['status']
        for host,origin,method,status in [
            (b'127.0.0.1:7861',b'https://khaledshukri.github.io','POST',200),
            (b'127.0.0.1:7861',b'https://evil.test','POST',403),
            (b'evil.test:7861',None,'GET',403),
            (b'127.0.0.1:7861',None,'POST',403),
            (b'127.0.0.1:7861',None,'GET',200),
        ]:self.assertEqual(asyncio.run(run(host,origin,method)),status)

    def test_gradio_cors_accepts_only_printform_origins(self):
        try:
            from gradio import route_utils
            from starlette.datastructures import Headers
        except ImportError:
            self.skipTest('gradio is not installed in this test environment')
        allow_printform_origins()
        mw = route_utils.CustomCORSMiddleware(None)
        def ok(origin):
            return mw.is_valid_origin(Headers({'host': '127.0.0.1:7861', 'origin': origin}))
        self.assertTrue(ok('https://khaledshukri.github.io'))
        self.assertFalse(ok('https://evil.test'))


if __name__=='__main__':unittest.main()
