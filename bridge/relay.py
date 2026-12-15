"""Volatile single-job relay. Behind a TLS reverse proxy, loopback only."""
import json, os, time, threading as th, secrets, collections
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
key=os.environ['EVA_SECRET']
origin=os.environ['EVA_ORIGIN']
q=th.Condition()
job=None
seen=0
hits=collections.deque()
now=time.monotonic
class Relay(BaseHTTPRequestHandler):
    def log_message(self,*a):pass
    def send(self,s=200,obj=None):
        raw=json.dumps(obj or {}).encode()
        self.send_response(s)
        self.send_header('Cache-Control','no-store')
        self.send_header('Access-Control-Allow-Origin',origin)
        self.send_header('Access-Control-Allow-Headers','Content-Type')
        self.send_header('Access-Control-Allow-Methods','POST, GET, OPTIONS')
        self.send_header('Content-Type','application/json')
        self.send_header('Content-Length',str(len(raw)))
        self.end_headers();self.wfile.write(raw)
    def do_GET(self):
        if self.path!='/health':return self.send(404)
        self.send(200,{'online':now()-seen<50 or job is not None,'busy':job is not None})
    def do_OPTIONS(self):self.send()
    def do_POST(self):
        global seen,job
        try:
            n=int(self.headers.get('Content-Length','0'))
            if not 0<n<=26000 or self.headers.get_content_type()!='application/json':raise ValueError()
            d=json.loads(self.rfile.read(n))
            if not isinstance(d,dict):raise ValueError()
        except Exception:return self.send(400)
        if self.path=='/work':
            if not secrets.compare_digest(self.headers.get('Authorization','').encode(),('Bearer '+key).encode()):return self.send(403)
            with q:
                seen=now()
                if job and d.get('id')==job['id']:
                    job['done']=d;q.notify_all()
                if not q.wait_for(lambda:job and not job.get('taken'),20):return self.send()
                job['taken']=True
                data={'id':job['id'],'body':job['body']}
            return self.send(200,data)
        if self.path!='/ask' or self.headers.get('Origin')!=origin:return self.send(403)
        if not all(isinstance(d.get(k),str) and 0<len(d[k].strip()) and len(d[k])<=n for k,n in [('anchor',180),('quote',2000),('question',650),('history',2500)]):return self.send(400)
        ip=self.headers.get('X-Real-IP','')
        with q:
            if job:return self.send(409)
            if now()-seen>50:return self.send(503)
            while hits and now()-hits[0][0]>86400:hits.popleft()
            if len(hits)>=65 or sum(1 for t,i in hits if now()-t<60 and i==ip)>=5:return self.send(429)
            hits.append((now(),ip))
            job={'id':secrets.token_hex(16),'body':{k:d[k] for k in ['anchor','quote','question','history']}}
            q.notify_all()
            q.wait_for(lambda:'done' in job,110)
            result=job.get('done',{});job=None
        if not result.get('reply'):return self.send(502)
        self.send(200,{'reply':result['reply'],'model':result.get('model')})
ThreadingHTTPServer(('127.0.0.1',8794),Relay).serve_forever()
