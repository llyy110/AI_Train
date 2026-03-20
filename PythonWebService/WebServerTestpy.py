# coding:utf-8
from spyne import Application
from spyne.protocol.soap import Soap11
from spyne.server.wsgi import WsgiApplication
from wsgiref.simple_server import make_server
from app import WebService


if __name__ == '__main__':

    soap_app = Application([WebService], 'http://webservice.tfc.tmri.com',
                           in_protocol=Soap11(validator='lxml'),  # SOAP协议，支持复杂类型
                           out_protocol=Soap11())
    wsgi_app = WsgiApplication(soap_app)
    host = "127.0.0.1"
    port = 8082

    server = make_server(host, port, wsgi_app)
    print('WebService Started')
    print('http://' + host + ':' + str(port) + '/?wsdl')

    server.serve_forever()
