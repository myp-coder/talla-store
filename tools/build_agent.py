#!/usr/bin/env python3
"""Writes agent/catalog.json and agent/knowledge.en.md / .ar.md from the store data. Run after build.py."""
import json, os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); J = lambda f: json.load(open(f'{R}/{f}', encoding='utf-8'))
BASE = os.environ.get('SITE_URL', 'https://myp-coder.github.io/talla-store/')
D, P = J('products.json'), J('policies.json'); rows = []
for p in D['products']:
    for s in p['stock']:
        z = next(x for x in p['sizes'] if x['id'] == s['size']); c = next((x for x in p['colours'] if x['id'] == s['colour']), None); q = '?shade='+c['id'] if c else ''
        rows.append(dict(sku=s['sku'], product_id=p['id'], category=p['category'], name_en=p['name_en'], name_ar=p['name_ar'], shade_id=c and c['id'], shade_en=c and c['name_en'], shade_ar=c and c['name_ar'], shade_note_en=c and c['note_en'], shade_note_ar=c and c['note_ar'], size_en=z['label_en'], size_ar=z['label_ar'], price_aed=z['price_aed'], sale_price_aed=z['sale_price'], pay_aed=z['sale_price'] or z['price_aed'], stock_qty=s['qty'], availability='out of stock' if not s['qty'] else 'low stock' if s['qty'] <= 5 else 'in stock', returnable=p['returnable'], url_en=f"{BASE}product/{p['slug']}.html{q}", url_ar=f"{BASE}ar/product/{p['slug']}.html{q}", image_url=f"{BASE}agent/images/{p['id']}.jpg"))
json.dump(dict(_notice=D['_notice'], currency='AED', vat_included=True, count=len(rows), variants=rows), open(f'{R}/agent/catalog.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
FL = D['contains_labels']
for l in ('en', 'ar'):
    t = lambda a, b: a if l == 'en' else b; o = [t('# Talla knowledge', '# معلومات طلة'), D['_notice' if l == 'en' else '_notice_ar'], '']
    for p in D['products']:
        pr = ', '.join(f"{z['label_'+l]}: {z['sale_price'] or z['price_aed']} AED"+(f" ({t('was', 'كان')} {z['price_aed']})" if z['sale_price'] else '') for z in p['sizes'])
        o += [f"## {p['name_'+l]} ({p['id']})", p['description_'+l], f"- {t('Price', 'السعر')}: {pr}", f"- {t('Page', 'الصفحة')}: {BASE}{'ar/' if l == 'ar' else ''}product/{p['slug']}.html"]
        if p['colours']: o.append(f"- {t('Shades', 'الدرجات')}: "+'; '.join(f"{c['name_'+l]} ({c['note_'+l]})" for c in p['colours']))
        o.append(f"- {t('How to use', 'طريقة الاستخدام')}: {p['how_to_use_'+l]}"); o += [f"- {s['label_'+l]}: {s['value_'+l]}" for s in p['specs'] if s['label_en'] != 'Size']
        o.append(f"- {t('Skin type', 'نوع البشرة')}: "+', '.join(s['name_'+l] for s in p['skin_types']))
        if p['ingredients_inci']:
            o.append(f"- {t('Key ingredients', 'المكونات الأساسية')}: "+', '.join(f"{k['inci']} {k['percent']:g}%" for k in p['key_ingredients'])); o.append(f"- {t('Full ingredients (INCI)', 'المكونات الكاملة (INCI)')}: {', '.join(p['ingredients_inci'])}")
            if p['may_contain']: o.append(f"- {t('May contain, by shade', 'قد يحتوي حسب الدرجة')}: {', '.join(p['may_contain'])}")
            for v, a, b in (('yes', 'Contains', 'يحتوي على'), ('no', 'Does not contain', 'لا يحتوي على')): o.append(f"- {t(a, b)}: "+(', '.join(FL[k][l] for k in FL if p['contains'][k] == v) or '-'))
        o.append(f"- {t('Warnings', 'تحذيرات')}: "+(' '.join(p['warnings_'+l]) or '-')); o += [f"- {t('Q', 'س')}: {f['question_'+l]} {t('A', 'ج')}: {f['answer_'+l]}" for f in p['faq']]; o += [f"- {t('Warranty', 'الضمان')}: {p['warranty']['text_'+l]}", '']
    open(f'{R}/agent/knowledge.{l}.md', 'w', encoding='utf-8').write('\n'.join(o))
print(len(rows), 'variants')
