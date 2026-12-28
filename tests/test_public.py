import unittest
from unittest.mock import patch
from fastapi.testclient import TestClient
from api.main import app, data
from api.data import prepare, LINK
from api import data as source

class PublicTest(unittest.TestCase):
    def setUp(self):
        self.client=TestClient(app)
    def test_dataset(self):
        doc=self.client.get('/api/snapshot').json()
        self.assertEqual(len(doc['items']),self.client.get('/api/health').json()['sample'])
        self.assertGreater(len(doc['items']),0)
        self.assertTrue(all(LINK.fullmatch(x['url']) and 'berlin' in x['location'].lower()
                            and 'description' not in x for x in doc['items']))
    def test_filters(self):
        matches=self.client.get('/api/jobs?skill=Python').json()['items']
        self.assertEqual(len(matches),min(50,sum('python' in x['skills'] for x in data['items'])))
        self.assertEqual(self.client.get('/api/jobs?limit=101').status_code,422)
        self.assertEqual(self.client.get('/api/jobs',params={'q':"x' OR 1=1 --"}).json()['items'],[])
    def test_url_filter(self):
        row=dict(title="Data engineer",company_name="A",url="https://www.arbeitnow.com/jobs/companies/a/title-123",
                 description='Python and AWS',location='Berlin',created_at=1700000000)
        matches=prepare([row,row,{**row,'url':'https://example.com'},{**row,'location':'Paris'},None])
        self.assertEqual(len(matches),1)
        self.assertEqual(matches[0]['skills'],['aws','python'])
    def test_unavailable(self):
        with patch.object(source,'_cache',None),patch.object(source,'_next',0),patch.object(source,'get_page',side_effect=ValueError):
            self.assertEqual(self.client.get('/api/live').status_code,503)
    def test_headers(self):
        self.assertIn("frame-ancestors 'none'",self.client.get('/api/health').headers['Content-Security-Policy'])
        self.assertEqual(self.client.post('/api/jobs').status_code,405)
    def test_stale(self):
        with patch.object(source,'_cache',{'items':[]}),patch.object(source,'_next',0),patch.object(source,'get_page',side_effect=ValueError):
            self.assertTrue(self.client.get('/api/live').json()['stale'])
