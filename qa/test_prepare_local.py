"""CPU/fake CLI only; never runs a slicer or printer."""
import time
import hashlib
import struct
import sys
import tempfile
import unittest
import importlib.util
import http.client
import json
import threading
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import Mock, patch
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from prepare_local import check_solid,prepare_model,profile_details,validate_model
from print_footprint import footprint
spec=importlib.util.spec_from_file_location('print_local_test',Path(__file__).resolve().parents[1]/'print-local.py')
print_local=importlib.util.module_from_spec(spec)
spec.loader.exec_module(print_local)

def tetra():
    a,b,c,d=(0.,0.,0.),(1.,0.,0.),(0.,1.,0.),(0.,0.,1.)
    faces=[(a,c,b),(a,b,d),(a,d,c),(b,c,d)]
    data=bytearray(284);struct.pack_into('<I',data,80,4)
    for i,t in enumerate(faces):struct.pack_into('<12fH',data,84+i*50,0,0,0,*sum(t,()),0)
    return bytes(data)

class PrepareTests(unittest.TestCase):
    profile = 'printer_model = M5\nnozzle_diameter = 0.4\nbed_shape = 0x0,235x0,235x235,0x235\n'
    gcode = 'G90\nM83\nG1 X10 Y20 Z0.2\nG1 X25 E1\n;TYPE:Support material\nG1 Y40 E1\n'

    def test_footprint_accounts_for_support_brim_and_line_width(self):
        area = footprint(self.gcode, self.profile)
        self.assertTrue(area['fits'])
        self.assertAlmostEqual(area['width'], 15.60, delta=.01)
        for comment in ('Skirt/Brim', 'Support material'):
            gcode = self.gcode + f';TYPE:{comment}\nG1 X234.9 E1\n'
            result = footprint(gcode, self.profile)
            self.assertFalse(result['fits'])
            self.assertAlmostEqual(result['over'][1], .20, delta=.01)
        relative = footprint(self.gcode + 'G91\nG1 X211 E1\n', self.profile)
        self.assertGreater(relative['over'][1], 1)
        for unsupported in ('G2 X30 Y30 I1 J1 E1', 'G20', 'G92 X0'):
            with self.assertRaises(ValueError):
                footprint(self.gcode + unsupported, self.profile)

    def test_out_of_bounds_cannot_stage_or_send(self):
        with tempfile.TemporaryDirectory() as directory:
            profile=Path(directory)/'m5.ini'
            profile.write_text(self.profile)
            handler=Mock()
            handler.server.options=SimpleNamespace(slicer='fake',profile=profile);handler.headers={}
            handler.server.pending_print=('stale',)
            printer={'id':'test-m5','index':1}

            def mock_slice(args, **kwargs):
                Path(args[args.index('--output')+1]).write_text(self.gcode+'G1 X236 E1\n')
                return SimpleNamespace(returncode=0)

            with patch.object(print_local.subprocess,'run',side_effect=mock_slice):
                print_local.PrintHandler.check_print(handler,tetra(),printer)
            self.assertEqual(handler.respond.call_args.kwargs['error'],'bed')
            self.assertIsNone(handler.server.pending_print)
            print_local.PrintHandler.confirm_print(handler,tetra(),printer)
            handler.ankerctl.assert_not_called()

    def test_windows_and_macos_paths_use_the_same_print_pipeline(self):
        with tempfile.TemporaryDirectory(prefix='Printform CLI ') as directory:
            root=Path(directory)
            windows=root/'prusa-slicer-console.exe'
            mac_app=root/'PrusaSlicer.app'
            mac_binary=mac_app/print_local.MAC_SLICER_BINARY
            mac_binary.parent.mkdir(parents=True)
            for binary in (windows,mac_binary):
                binary.touch()
            for platform,configured,expected in [('win32',windows,windows),('darwin',mac_app,mac_binary),('darwin',mac_binary,mac_binary)]:
                with self.subTest(platform=platform,path=configured.name):
                    slicer=print_local.resolve_slicer(configured,platform)
                    self.assertEqual(slicer,expected.resolve())
                    handler=Mock()
                    profile=root/'M5 PLA.ini'
                    profile.write_text(self.profile)
                    handler.server.options=SimpleNamespace(slicer=slicer,profile=profile);handler.headers={}
                    handler.server.pending_print=None
                    printer={'id':'test-m5','index':1}
                    def fake_send(*args, **kwargs):
                        self.assertEqual(Path(args[-1]).read_text(), self.gcode)
                        return SimpleNamespace(returncode=0,stdout='Successfully sent print job',stderr='')
                    handler.ankerctl.side_effect=fake_send
                    def slice_model(args,**kwargs):
                        self.assertEqual(args[0],str(expected.resolve()))
                        self.assertEqual(Path(args[-1]).read_bytes(),tetra())
                        Path(args[args.index('--output')+1]).write_text(self.gcode)
                        return SimpleNamespace(returncode=0)
                    with patch.object(print_local.subprocess,'run',side_effect=slice_model) as slicer_call:
                        print_local.PrintHandler.check_print(handler,tetra(),printer)
                    slicer_call.assert_called_once()
                    handler.ankerctl.assert_not_called()
                    token=handler.respond.call_args.kwargs['token']
                    handler.headers={'X-Printform-Confirmation':'invalid'}
                    print_local.PrintHandler.confirm_print(handler,tetra(),printer)
                    self.assertEqual(handler.respond.call_args.kwargs,{'error':'expired'})
                    handler.ankerctl.assert_not_called()
                    handler.headers={'X-Printform-Confirmation':token}
                    print_local.PrintHandler.confirm_print(handler,tetra(),printer)
                    self.assertEqual([c.args[:2] for c in handler.ankerctl.call_args_list], [('pppp','lan-search'), ('--printer','1')])
                    self.assertEqual(handler.ankerctl.call_args.args[:4],('--printer','1','pppp','print-file'))
                    handler.respond.assert_called_with(200,accepted=True)
                    print_local.PrintHandler.confirm_print(handler,tetra(),printer)
                    self.assertEqual([c.args[:2] for c in handler.ankerctl.call_args_list], [('pppp','lan-search'), ('--printer','1')])

    def test_macos_search_and_missing_path_errors(self):
        app=Path('/Applications/PrusaSlicer.app')
        expected=app/print_local.MAC_SLICER_BINARY
        with patch.object(Path,'is_file',lambda p:p==expected):
            self.assertEqual(print_local.resolve_slicer(None,'darwin'),expected.resolve())
        with patch.object(Path,'is_file',return_value=False):
            with self.assertRaisesRegex(ValueError,'PrusaSlicer.app was not found'):
                print_local.resolve_slicer(None,'darwin')
        with self.assertRaisesRegex(ValueError,'slicer is required'):
            print_local.resolve_slicer(None,'win32')
        with tempfile.TemporaryDirectory() as directory:
            with self.assertRaisesRegex(ValueError,'app bundle is missing'):
                print_local.resolve_slicer(Path(directory)/'Missing.app','darwin')

    def test_isolated_http_preview_and_prepare_only_print_lock(self):
        spec=importlib.util.spec_from_file_location('print_local_test',Path(__file__).resolve().parents[1]/'print-local.py')
        module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
        calls=[]
        def fake_prepare(data,options,settings,**extra):
            calls.append(settings);return {'gcode':'G90\n','sent':False}
        module.prepare_model=fake_prepare
        class Handler(module.PrintHandler):
            def log_message(self,*args):pass
            def ankerctl(self,*args,**kwargs):raise AssertionError('printer must never be called')
        with tempfile.TemporaryDirectory() as directory:
            profile=Path(directory)/'m5.ini';profile.write_text('printer_model = M5\nfilament_type = PLA\nnozzle_diameter = 0.4\nbed_shape = 0x0,235x0,235x235,0x235\n')
            with ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=directory)) as server:
                server.options=SimpleNamespace(profile=profile,prepare_only=True);server.job=threading.Lock()
                thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
                def request(path,origin=None):
                    connection=http.client.HTTPConnection('127.0.0.1',server.server_port)
                    headers={'Origin':origin or f'http://127.0.0.1:{server.server_port}','Content-Type':'model/stl','X-Printform-Layer':'.2','X-Printform-Infill':'15','X-Printform-Support':'profile'}
                    connection.request('POST',path,body=tetra(),headers=headers)
                    response=connection.getresponse();status=response.status;body=json.loads(response.read());connection.close();return status,body
                try:
                    status,body=request('/api/m5/slice');self.assertEqual(status,200);self.assertFalse(body['sent']);self.assertEqual(len(calls),1)
                    self.assertEqual(request('/api/m5/print')[0],403)
                    self.assertEqual(request('/api/m5/slice','https://untrusted.invalid')[0],403)
                    self.assertEqual(len(calls),1)
                    def get(path,origin=None):
                        connection=http.client.HTTPConnection('127.0.0.1',server.server_port)
                        connection.request('GET',path,headers={'Origin':origin} if origin else {})
                        response=connection.getresponse();response.read();connection.close();return response.status
                    self.assertNotEqual(get('/api/m5/prepare'),403)   # a normal same-origin page request has no Origin header
                    self.assertNotEqual(get('/api/m5/prepare',f'http://127.0.0.1:{server.server_port}'),403)
                    self.assertEqual(get('/api/m5/prepare','https://untrusted.invalid'),403)   # another web page is refused for reads too
                    self.assertEqual(get('/api/m5/printers','https://untrusted.invalid'),403)
                    connection=http.client.HTTPConnection('127.0.0.1',server.server_port)
                    connection.request('GET','/api/m5/printers');answer=connection.getresponse()
                    self.assertEqual((answer.status,json.loads(answer.read())['error']),(403,'prepare_only'));connection.close()   # preview mode says so, not 'ankerctl broken'
                finally:server.shutdown();thread.join()

    def test_ankerctl_home_is_looked_up_each_time_and_uses_its_own_python(self):
        with tempfile.TemporaryDirectory() as directory:
            home=Path(directory)/'ankerctl'
            options=SimpleNamespace(ankerctl_home=home,ankerctl=None)
            with self.assertRaises(OSError):
                print_local.ankerctl_command(options)  # not installed yet: the page says so, nothing runs
            python=home/'venv'/'Scripts'/'python.exe';script=home/'src'/'ankerctl.py'
            for path in (python,script):
                path.parent.mkdir(parents=True);path.write_text('')
            self.assertEqual(print_local.ankerctl_command(options),[str(python),str(script)])  # no restart needed

    def test_prepare_only_uses_slicer_and_disables_postprocessing(self):
        with tempfile.TemporaryDirectory() as directory:
            profile=Path(directory)/'m5.ini';profile.write_text('printer_model = M5\nfilament_type = PLA\nnozzle_diameter = 0.4\nbed_shape = 0x0,235x0,235x235,0x235\npost_process = private-script\n')
            options=SimpleNamespace(profile=profile,slicer=Path('fake-slicer'))
            calls=[]
            def run(args,**kwargs):
                calls.append(args)
                settings=Path(args[4]).read_text()
                self.assertIn('post_process = \n',settings)
                self.assertIn('support_material = 1',settings)
                Path(args[args.index('--output')+1]).write_text('G90\nG1 X0 Y0 Z0.2\nG1 X10 E1\n')
                return SimpleNamespace(returncode=0)
            result=prepare_model(tetra(),options,{'layer':'.2','density':'15','support':'auto'},run=run)
            self.assertFalse(result['sent']);self.assertEqual(len(calls),1)
            self.assertEqual(calls[0][0],'fake-slicer')
            self.assertEqual(result['profile']['material'],'PLA')

    def test_prepare_reports_bed_use_without_blocking(self):
        # The preview and the G-code download are never blocked; the result only says how much bed the toolpaths use.
        with tempfile.TemporaryDirectory() as directory:
            profile=Path(directory)/'m5.ini'
            profile.write_text('printer_model = M5\nfilament_type = PLA\nnozzle_diameter = 0.4\nbed_shape = 0x0,235x0,235x235,0x235\n')
            options=SimpleNamespace(profile=profile,slicer=Path('fake-slicer'))
            def run_for(text):
                def run(args,**kwargs):
                    Path(args[args.index('--output')+1]).write_text(text);return SimpleNamespace(returncode=0)
                return run
            settings={'layer':'.2','density':'15','support':'auto'}
            inside=prepare_model(tetra(),options,settings,run=run_for('G90\nM82\nG1 X10 Y10 Z0.2\nG1 X50 Y50 E1\n'))
            self.assertTrue(inside['area']['fits'])
            outside=prepare_model(tetra(),options,settings,run=run_for('G90\nM82\nG1 X10 Y10 Z0.2\nG1 X240 Y50 E1\n'))
            self.assertFalse(outside['area']['fits']);self.assertIn('G1 X240',outside['gcode'])   # reported, still returned
            odd=prepare_model(tetra(),options,settings,run=run_for('G90\nM600\nG1 X1 Y1 E1\n'))
            self.assertIsNone(odd['area']);self.assertIn('M600',odd['gcode'])   # a G-code the checker cannot read is not an error here

    def test_generated_profile_corrects_the_vendor_bed_typo(self):
        spec2=importlib.util.spec_from_file_location('make_m5_profile_test',Path(__file__).resolve().parents[1]/'make_m5_profile.py')
        module=importlib.util.module_from_spec(spec2);spec2.loader.exec_module(module)
        text='printer_model = M5\nnozzle_diameter = 0.4\nbed_shape = 0x0,235-0,235x235,0x235\n'
        fixed=module.fix_bed_shape('0x0,235-0,235x235,0x235')
        self.assertEqual(fixed,'0x0,235x0,235x235,0x235')
        self.assertTrue(footprint('G90\nM82\nG1 X10 Y10 Z0.2\nG1 X50 Y50 E1\n',text.replace('0x0,235-0,235x235,0x235',fixed))['fits'])

    def test_invalid_model_settings_and_profile_never_run_cli(self):
        with tempfile.TemporaryDirectory() as directory:
            profile=Path(directory)/'m5.ini';profile.write_text('printer_model = M5\nfilament_type = PLA\nnozzle_diameter = 0.4\nbed_shape = 0x0,235x0,235x235,0x235\n')
            options=SimpleNamespace(profile=profile,slicer=Path('fake'))
            def forbidden(*a,**kw):self.fail('must not run CLI')
            with self.assertRaises(ValueError):prepare_model(b'invalid',options,{},run=forbidden)
            with self.assertRaises(ValueError):prepare_model(tetra(),options,{'layer':'.8','density':'15','support':'auto'},run=forbidden)
            profile.write_text('printer_model = OTHER\n')
            with self.assertRaises(ValueError):prepare_model(tetra(),options,{'layer':'.2','density':'15','support':'auto'},run=forbidden)


class Round4Tests(unittest.TestCase):
    def single_triangle(self):
        data = bytearray(134)
        struct.pack_into('<I', data, 80, 1)
        struct.pack_into('<12fH', data, 84, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 1, 0)
        return bytes(data)

    def test_the_server_refuses_a_single_triangle_but_accepts_a_closed_solid(self):
        with self.assertRaises(ValueError):
            validate_model(self.single_triangle())
        validate_model(tetra())

    def test_open_or_inconsistent_meshes_are_refused(self):
        data = bytearray(tetra())
        struct.pack_into('<I', data, 80, 3)
        with self.assertRaises(ValueError):
            validate_model(bytes(data[:84 + 150]))
        flipped = bytearray(tetra())
        a = struct.unpack_from('<9f', flipped, 84 + 12)
        struct.pack_into('<9f', flipped, 84 + 12, *a[3:6], *a[0:3], *a[6:9])
        with self.assertRaises(ValueError):
            validate_model(bytes(flipped))

    def test_a_profile_without_a_bed_is_not_ready(self):
        with tempfile.TemporaryDirectory() as directory:
            profile = Path(directory) / 'm5.ini'
            profile.write_text('printer_model = M5\nfilament_type = PLA\nnozzle_diameter = 0.4\n')
            self.assertFalse(profile_details(profile)['ready'])
            profile.write_text('printer_model = M5\nfilament_type = PLA\nnozzle_diameter = 0.4\nbed_shape = 0x0,235x0,235x235,0x235\n')
            details = profile_details(profile)
            self.assertTrue(details['ready'])
            self.assertEqual(len(details['hash']), 64)

    def test_a_profile_changed_after_review_is_refused_and_the_slicer_reads_a_private_copy(self):
        with tempfile.TemporaryDirectory() as directory:
            profile = Path(directory) / 'm5.ini'
            text = 'printer_model = M5\nfilament_type = PLA\nnozzle_diameter = 0.4\nbed_shape = 0x0,235x0,235x235,0x235\n'
            profile.write_text(text)
            reviewed = profile_details(profile)['hash']
            seen = {}

            def fake(args, **kwargs):
                first = args.index('--load')
                seen['path'] = Path(args[first + 1])
                profile.write_text(text.replace('PLA', 'ABS'))  # changed while slicing: the private copy must not change
                seen['copy'] = seen['path'].read_text()
                Path(args[args.index('--output') + 1]).write_text(PrepareTests.gcode)
                return SimpleNamespace(returncode=0)

            options = SimpleNamespace(slicer='fake', profile=profile)
            settings = {'layer': '.2', 'density': '15', 'support': 'auto'}
            prepare_model(tetra(), options, settings, run=fake, expected_hash=reviewed)
            self.assertIn('PLA', seen['copy'])
            self.assertNotEqual(seen['path'], profile)
            with self.assertRaises(ValueError):
                prepare_model(tetra(), options, settings, run=fake, expected_hash=reviewed)

    def test_head_requests_get_the_same_origin_check(self):
        with tempfile.TemporaryDirectory() as directory:
            class Handler(print_local.PrintHandler):
                def log_message(self, *args):
                    pass

            with ThreadingHTTPServer(('127.0.0.1', 0), partial(Handler, directory=directory)) as server:
                server.options = SimpleNamespace()
                threading.Thread(target=server.serve_forever, daemon=True).start()
                try:
                    for origin, expected in ((None, {200, 404}), ('https://foreign.example', {403})):
                        connection = http.client.HTTPConnection('127.0.0.1', server.server_port)
                        connection.request('HEAD', '/index.html', headers={'Origin': origin} if origin else {})
                        self.assertIn(connection.getresponse().status, expected)
                        connection.close()
                finally:
                    server.shutdown()


class PrintSafetyTests(unittest.TestCase):
    def pending(self, handler, model, expiry_offset=300, token='tok', printer_id='p1'):
        import hashlib, time
        handler.server.pending_print = (token, printer_id, hashlib.sha256(model).digest(), time.monotonic() + expiry_offset, b'G1 X1\n')
        handler.headers = {'X-Printform-Confirmation': token}

    def test_confirm_needs_the_same_token_printer_and_model_and_is_single_use(self):
        printer = {'id': 'p1', 'index': 1}
        for label in ['token', 'printer', 'model', 'expired']:
            handler = Mock()
            model = tetra()
            self.pending(handler, model, expiry_offset=-1 if label == 'expired' else 300)
            if label == 'token':
                handler.headers = {'X-Printform-Confirmation': 'wrong'}
            use_printer = {'id': 'other', 'index': 2} if label == 'printer' else printer
            use_model = model[:-1] + b'\x01' if label == 'model' else model
            print_local.PrintHandler.confirm_print(handler, use_model, use_printer)
            self.assertEqual(handler.respond.call_args.kwargs['error'], 'expired', label)
            handler.ankerctl.assert_not_called()
        handler = Mock()
        model = tetra()
        self.pending(handler, model)
        handler.ankerctl.return_value = SimpleNamespace(returncode=0, stdout='Successfully sent print job', stderr='')
        print_local.PrintHandler.confirm_print(handler, model, printer)
        self.assertTrue(handler.respond.call_args.kwargs['accepted'])
        self.assertIsNone(handler.server.pending_print)  # a token works once

    def test_an_expired_check_is_cleared_from_memory(self):
        handler = Mock()
        self.pending(handler, tetra(), expiry_offset=-1)
        print_local.PrintHandler.confirm_print(handler, tetra(), {'id': 'p1', 'index': 1})
        self.assertIsNone(handler.server.pending_print)

    def test_registered_printers_lists_only_m5_with_an_id(self):
        output = ('printer: 0\n  id: abc\n  name: Desk M5\n  model: V8111\n'
                  'printer: 1\n  id: zzz\n  name: Other\n  model: V9999\n'
                  'printer: 2\n  name: No id\n  model: V8111\n'
                  'printer: x\n  id: bad\n  model: V8111\n')
        self.assertEqual(print_local.registered_printers(output), [{'index': 0, 'id': 'abc', 'name': 'Desk M5'}])
        self.assertEqual(print_local.registered_printers(''), [])

    def test_the_print_server_takes_its_port_exclusively(self):
        first = print_local.ExclusiveServer(('127.0.0.1', 0), print_local.PrintHandler)
        try:
            with self.assertRaises(OSError):
                print_local.ExclusiveServer(('127.0.0.1', first.server_port), print_local.PrintHandler)
        finally:
            first.server_close()

    def test_the_slice_route_forces_text_gcode(self):
        with tempfile.TemporaryDirectory() as directory:
            profile = Path(directory) / 'm5.ini'
            profile.write_text('filament_type = PLA\n' + PrepareTests.profile)
            seen = {}

            def fake(args, **kwargs):
                first = args.index('--load')
                second = args.index('--load', first + 1)
                seen['ini'] = Path(args[second + 1]).read_text()
                Path(args[args.index('--output') + 1]).write_text(PrepareTests.gcode)
                return SimpleNamespace(returncode=0)

            prepare_model(tetra(), SimpleNamespace(slicer='fake', profile=profile), {'layer': '.2', 'density': '15', 'support': 'auto'}, run=fake)
            self.assertIn('binary_gcode = 0', seen['ini'])


class SiteBridgeTests(unittest.TestCase):
    """Only our own website (and the helper's own page) may reach the printer routes."""

    def test_only_the_official_site_reaches_the_printer_routes_and_never_the_files(self):
        with tempfile.TemporaryDirectory() as directory:
            profile = Path(directory)/'m5.ini'
            profile.write_text('printer_model = M5\nfilament_type = PLA\nnozzle_diameter = 0.4\nbed_shape = 0x0,235x0,235x235,0x235\n')
            server = ThreadingHTTPServer(('127.0.0.1', 0), partial(print_local.PrintHandler, directory=directory))
            server.options = SimpleNamespace(profile=profile, prepare_only=False)
            server.job = threading.Lock()
            threading.Thread(target=server.serve_forever, daemon=True).start()

            def ask(method, path, origin, host=None):
                connection = http.client.HTTPConnection('127.0.0.1', server.server_port, timeout=10)
                headers = {'Origin': origin} if origin else {}
                if host:
                    headers['Host'] = host
                connection.request(method, path, headers=headers)
                answer = connection.getresponse()
                answer.read()
                connection.close()
                return answer.status, answer.getheader('Access-Control-Allow-Origin'), answer.getheader('Access-Control-Allow-Private-Network')

            try:
                with patch.object(print_local.PrintHandler, 'log_message', lambda *a: None):
                    site = print_local.SITE
                    self.assertEqual(ask('OPTIONS', '/api/m5/print', site), (204, site, 'true'))
                    self.assertEqual(ask('GET', '/api/m5/prepare', site)[:2], (200, site))
                    for other in ('https://evil.example', site + '.evil.example', 'https://abc.khaledshukri.github.io', 'null'):
                        self.assertEqual(ask('OPTIONS', '/api/m5/print', other), (403, None, None))
                        self.assertEqual(ask('GET', '/api/m5/prepare', other)[:2], (403, None))
                        self.assertEqual(ask('POST', '/api/m5/print', other)[:2], (403, None))
                    self.assertEqual(ask('GET', '/m5.ini', site)[:2], (403, None))          # files stay private
                    self.assertEqual(ask('OPTIONS', '/m5.ini', site), (403, None, None))
                    self.assertEqual(ask('GET', '/api/m5/prepare', site, host='attacker.test')[0], 403)
                    server.options.site = ''                                                # switched off
                    self.assertEqual(ask('OPTIONS', '/api/m5/print', site), (403, None, None))
            finally:
                server.shutdown()
                server.server_close()


class AutoLoginTests(unittest.TestCase):
    def test_the_studio_sign_in_is_found_and_imported_only_when_no_m5_is_registered(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            for folder in ('eufyMake Studio Profile/cache', 'OtherApp'):
                (root/folder).mkdir(parents=True)
                (root/folder/'login.json').write_text('{}')
            self.assertEqual(print_local.studio_logins([root]), [root/'eufyMake Studio Profile/cache/login.json'])
            self.assertEqual(print_local.studio_logins([root/'OtherApp']), [])
        registered = []
        calls = []

        def ankerctl(*args, **kwargs):
            calls.append(args[:2])
            if args[:2] == ('config', 'import'):
                registered.append(True)
                return SimpleNamespace(returncode=0, stdout='')
            out = 'printer: 0\n  id: a\n  name: M5\n  model: V8111\n' if registered else ''
            return SimpleNamespace(returncode=0, stdout=out)

        handler = Mock()
        handler.server.options = SimpleNamespace(prepare_only=False, ankerctl_home=Path('home'))
        handler.ankerctl = ankerctl
        with patch.object(print_local, 'studio_logins', lambda: [Path('login.json')]):
            self.assertEqual([p['id'] for p in print_local.PrintHandler.printers(handler)], ['a'])
            self.assertEqual(calls.count(('config', 'import')), 1)
            calls.clear()
            print_local.PrintHandler.printers(handler)
            self.assertNotIn(('config', 'import'), calls)   # already registered: nothing imported again


class DirectPrintFixTests(unittest.TestCase):
    def handler(self, **options):
        handler = Mock()
        handler.server = SimpleNamespace(options=SimpleNamespace(**options), pending_print=None, sign_in_window=None)
        return handler

    def test_a_printer_that_does_not_answer_is_reported_and_nothing_is_sent(self):
        handler = self.handler()
        handler.server.pending_print = ('t', 'a', hashlib.sha256(b'm').digest(), time.monotonic()+60, b'G28')
        handler.headers = {'X-Printform-Confirmation': 't'}
        handler.ankerctl.return_value = SimpleNamespace(returncode=0, stdout='', stderr='[E] No printers responded within timeout.')
        print_local.PrintHandler.confirm_print(handler, b'm', {'id': 'a', 'index': 0})
        handler.respond.assert_called_once_with(502, error='offline')
        self.assertEqual([c.args[:2] for c in handler.ankerctl.call_args_list], [('pppp', 'lan-search')])

    def test_the_sign_in_window_opens_once_and_only_with_ankerctl(self):
        handler = self.handler(ankerctl=Path('ankerctl.py'), ankerctl_home=None)
        window = Mock(); window.poll.return_value = None
        with patch.object(print_local, 'open_sign_in_window', return_value=window) as opened:
            print_local.PrintHandler.sign_in(handler)
            print_local.PrintHandler.sign_in(handler)
        self.assertEqual(opened.call_count, 1)
        self.assertEqual(opened.call_args.args[0][1], 'ankerctl.py')
        broken = self.handler(ankerctl=None, ankerctl_home=Path('nowhere'))
        print_local.PrintHandler.sign_in(broken)
        broken.respond.assert_called_once_with(503, error='setup')

    def test_supports_are_added_unless_the_page_says_the_model_has_a_hinge(self):
        for headers, wanted in (({}, 'support_material = 1'), ({'X-Printform-No-Support': '1'}, 'support_material = 0')):
            with tempfile.TemporaryDirectory() as directory:
                profile = Path(directory) / 'p.ini'; profile.write_text('x = 1')
                handler = self.handler(profile=profile, slicer=Path('slicer'))
                handler.headers = headers
                seen = []
                def run(args, **kwargs):
                    seen.append(Path(args[4]).read_text())
                    return SimpleNamespace(returncode=1, stderr=b'', stdout=b'')
                with patch.object(print_local.subprocess, 'run', run):
                    print_local.PrintHandler.check_print(handler, b'x', {'id': 'a'})
                self.assertIn(wanted, seen[0])

    def test_ankerctl_runs_in_utf8_so_an_arabic_printer_name_does_not_crash_it(self):
        handler = self.handler(ankerctl=Path('ankerctl.py'), ankerctl_home=None)
        with patch.object(print_local.subprocess, 'run') as run:
            print_local.PrintHandler.ankerctl(handler, 'config', 'show', timeout=5)
        self.assertEqual(run.call_args.kwargs['env']['PYTHONUTF8'], '1')


class Round7Tests(unittest.TestCase):
    def test_two_bodies_touching_at_one_point_are_refused(self):
        def tet(a, b, c, d):
            return [(a, c, b), (a, b, d), (b, c, d), (c, a, d)]
        def stl(tris):
            data = bytearray(80) + struct.pack('<I', len(tris))
            for tri in tris:
                data += struct.pack('<12fH', 0, 0, 0, *[c for v in tri for c in v], 0)
            return bytes(data)
        first = tet((0, 0, 0), (10, 0, 0), (0, 10, 0), (0, 0, 10))
        second = tet((0, 0, 0), (-10, 0, 0), (0, -10, 0), (-1, -1, 10))
        check_solid(stl(first), 4)
        with self.assertRaises(ValueError):
            check_solid(stl(first + second), 8)


if __name__ == '__main__':
    unittest.main()


class QualityTests(unittest.TestCase):
    """Owner request 10 Dec 2026: Fast / Normal / Fine for direct printing, Arachne walls on every slice, the slicer's estimate shown."""
    profile = {'nozzle': .4}

    def test_each_quality_gives_arachne_and_its_own_layer(self):
        from prepare_local import quality_config
        fast, normal, fine = (quality_config(q, self.profile) for q in ('fast', 'normal', 'fine'))
        for config in (fast, normal, fine):
            self.assertIn('perimeter_generator = arachne', config)
        self.assertIn('layer_height = 0.28', fast)
        self.assertNotIn('layer_height', normal)                       # the profile's own layer
        self.assertIn('layer_height = 0.12', fine)
        self.assertIn('support_material_style = organic', fine)
        self.assertIn('external_perimeter_speed = 60', fine)

    def test_unknown_quality_is_refused_and_a_thick_layer_never_exceeds_the_nozzle(self):
        from prepare_local import quality_config
        with self.assertRaises(ValueError):
            quality_config('ultra', self.profile)
        self.assertNotIn('layer_height', quality_config('fast', {'nozzle': .25}))   # 0.28 > 80% of a 0.25 nozzle

    def test_layer_preview_settings_also_use_arachne(self):
        from prepare_local import settings_config
        config = settings_config({'layer': '.2', 'density': '15', 'support': 'profile'}, {'nozzle': .4})
        self.assertTrue(config.startswith('perimeter_generator = arachne\n'))

    def test_estimate_reads_the_slicer_comments(self):
        from prepare_local import gcode_estimate
        gcode = 'G1 X1\n; filament used [g] = 31.74\n; estimated printing time (normal mode) = 58m 58s\n'
        self.assertEqual(gcode_estimate(gcode), {'grams': 31.7, 'time': '58m 58s'})
        self.assertEqual(gcode_estimate('G1 X1\n'), {})

    def test_check_print_refuses_an_unknown_quality_before_slicing(self):
        handler = Mock()
        handler.server.options = SimpleNamespace(profile=Path(__file__).with_name('m5-test-profile.ini'))
        handler.headers = {'X-Printform-Quality': 'ultra'}
        with tempfile.TemporaryDirectory() as directory:
            profile = Path(directory) / 'p.ini'
            profile.write_text('printer_model = M5\nfilament_type = PLA\nnozzle_diameter = 0.4\nbed_shape = 0x0,235x0,235x235,0x235\n', encoding='utf-8')
            handler.server.options = SimpleNamespace(profile=profile, slicer=Path('missing-slicer.exe'))
            with patch.object(print_local.subprocess, 'run') as run:
                print_local.PrintHandler.check_print(handler, tetra(), {'id': 'p1', 'index': 1})
                run.assert_not_called()
        self.assertEqual(handler.respond.call_args.args[0], 409)
        self.assertEqual(handler.respond.call_args.kwargs['error'], 'settings')
