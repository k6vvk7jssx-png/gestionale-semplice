from http.server import BaseHTTPRequestHandler
import json
import os
from supabase import create_client, Client

# Vercel prenderà le chiavi di Supabase in modo sicuro dalle sue impostazioni
SUPABASE_URL = os.environ.get("SUPABASE_URL")
SUPABASE_KEY = os.environ.get("SUPABASE_KEY")

class handler(BaseHTTPRequestHandler):
    
    # Questo serve per permettere al nostro frontend di comunicare col backend senza blocchi di sicurezza (CORS)
    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()

    # Quando il frontend invia i dati, eseguiamo questo blocco:
    def do_POST(self):
        try:
            # 1. Leggiamo i dati in arrivo
            content_length = int(self.headers['Content-Length'])
            post_data = self.rfile.read(content_length)
            dati = json.loads(post_data)

            lordo = float(dati.get('lordo', 0))
            regime = dati.get('regime', 'forfettario')
            user_id = dati.get('user_id')

            # 2. Logica Calcolo Tasse
            # Se forfettario togliamo il 22%, se ordinario il 46%
            tasse = lordo * 0.22 if regime == 'forfettario' else lordo * 0.46
            netto = lordo - tasse

            # 3. Salvataggio su Supabase (solo se abbiamo configurato le chiavi)
            if SUPABASE_URL and SUPABASE_KEY:
                supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)
                # Inseriamo il netto nella tabella 'transazioni'
                supabase.table('transazioni').insert({
                    "user_id": user_id,
                    "tipo": "entrata",
                    "categoria": "Lavoro",
                    "importo": netto,
                    "descrizione": f"Incasso lordo ({regime})"
                }).execute()

            # 4. Rispondiamo al frontend col risultato
            self.send_response(200)
            self.send_header('Content-type', 'application/json')
            self.send_header('Access-Control-Allow-Origin', '*')
            self.end_headers()
            
            risposta = {
                "successo": True,
                "lordo_inserito": lordo,
                "tasse_calcolate": tasse,
                "netto_rimanente": netto
            }
            self.wfile.write(json.dumps(risposta).encode('utf-8'))
            
        except Exception as e:
            # Se qualcosa va storto, inviamo l'errore
            self.send_response(500)
            self.send_header('Content-type', 'application/json')
            self.send_header('Access-Control-Allow-Origin', '*')
            self.end_headers()
            self.wfile.write(json.dumps({'errore': str(e)}).encode('utf-8'))