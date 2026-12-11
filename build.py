# Genera una carpeta por cliente a partir de template.html. Uso: python3 build.py
import time, os
CLIENTES = [('weber','Weber'),('gulli','Clínica Dra. Gulli'),('noctis','Noctis')]
V = time.strftime('%Y%m%d%H%M')
t = open('template.html', encoding='utf-8').read()
for slug, nombre in CLIENTES:
    os.makedirs(slug, exist_ok=True)
    open(f'{slug}/index.html','w',encoding='utf-8').write(t.replace('{{SLUG}}',slug).replace('{{CLIENTE}}',nombre).replace('{{V}}',V))
open('index.html','w',encoding='utf-8').write('<!DOCTYPE html><meta charset="utf-8"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=https://soyevelyna.com/"><title>EvelynA</title>')
print('ok', V)
