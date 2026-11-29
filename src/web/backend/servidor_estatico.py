# Servidor estático para desarrollo local
#
# HTTP en este equipo:
#     python3 src/web/backend/servidor_estatico.py
#
# HTTPS para abrir la página desde un teléfono (el micrófono lo exige):
#     python3 src/web/backend/servidor_estatico.py --https
#
# Con --https se usa un certificado autofirmado. Si no existe, se genera con
# openssl en .certificados/ (ignorado por git). El navegador mostrará una
# advertencia la primera vez: es esperable con un certificado propio.

import argparse
import http.server
import os
import shutil
import socket
import socketserver
import ssl
import subprocess
import sys

RAIZ_PROYECTO = os.path.abspath(
    os.path.join(os.path.dirname(__file__), '..', '..', '..')
)
WEB_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
DIR_CERTIFICADOS = os.path.join(RAIZ_PROYECTO, '.certificados')


class CustomHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=WEB_DIR, **kwargs)

    def end_headers(self):
        # Durante el desarrollo cada recarga debe usar el código actual. Sin
        # esta cabecera, el navegador puede conservar módulos JavaScript viejos
        # y producir verificaciones engañosas después de una corrección.
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def do_GET(self):
        if self.path in ['/', '/index.html']:
            self.path = '/templates/index.html'
        elif self.path == '/archivos':
            self.path = '/archivos/templates/index.html'
        return super().do_GET()


def ip_local():
    """IP de este equipo en la red local, para abrir la página desde otro."""
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as conexion:
            # No envía nada: solo pregunta qué interfaz usaría el sistema.
            conexion.connect(('10.255.255.255', 1))
            return conexion.getsockname()[0]
    except OSError:
        return None


def preparar_certificado(certificado, clave):
    if os.path.exists(certificado) and os.path.exists(clave):
        return

    if shutil.which('openssl') is None:
        sys.exit(
            'No se encontró openssl para generar el certificado. Instálalo o '
            'indica uno propio con --certificado y --clave.'
        )

    os.makedirs(os.path.dirname(certificado), exist_ok=True)
    ip = ip_local()
    nombres = 'DNS:localhost,IP:127.0.0.1' + (f',IP:{ip}' if ip else '')
    subprocess.run(
        [
            'openssl', 'req', '-x509', '-newkey', 'rsa:2048', '-nodes',
            '-days', '365', '-subj', '/CN=SONAR local',
            '-addext', f'subjectAltName={nombres}',
            '-keyout', clave, '-out', certificado,
        ],
        check=True,
        capture_output=True,
    )
    print(f'Certificado autofirmado creado en {os.path.dirname(certificado)}')


def main():
    parser = argparse.ArgumentParser(description='Servidor estático de SONAR')
    parser.add_argument('--puerto', type=int, default=None,
                        help='puerto (por defecto 8000, o 8443 con --https)')
    parser.add_argument('--https', action='store_true',
                        help='servir por HTTPS con un certificado autofirmado')
    parser.add_argument('--certificado',
                        default=os.path.join(DIR_CERTIFICADOS, 'certificado.pem'))
    parser.add_argument('--clave',
                        default=os.path.join(DIR_CERTIFICADOS, 'clave.pem'))
    argumentos = parser.parse_args()

    puerto = argumentos.puerto or (8443 if argumentos.https else 8000)
    esquema = 'https' if argumentos.https else 'http'

    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.TCPServer(('', puerto), CustomHandler) as httpd:
        if argumentos.https:
            preparar_certificado(argumentos.certificado, argumentos.clave)
            contexto = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
            contexto.load_cert_chain(argumentos.certificado, argumentos.clave)
            httpd.socket = contexto.wrap_socket(httpd.socket, server_side=True)

        print(f'Servidor estático corriendo en {esquema}://localhost:{puerto}/')
        ip = ip_local()
        if ip:
            print(f'Desde otro dispositivo de la misma red: {esquema}://{ip}:{puerto}/')
        if not argumentos.https:
            print('Para usar el micrófono desde un teléfono, inicia con --https.')
        print(f'Raíz de archivos: {WEB_DIR}')
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print('\nServidor detenido.')


if __name__ == '__main__':
    main()
