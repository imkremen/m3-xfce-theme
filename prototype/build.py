import json
import os
O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'')
I=dict(
folder='M3 6a2 2 0 0 1 2-2h4l2 3h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z',
home='M4 11l8-7 8 7v9h-6v-6h-4v6H4Z', doc='M6 3h8l4 4v14H6ZM14 3v4h4M9 12h6M9 16h6', down='M12 4v11M7 11l5 5 5-5M5 20h14',
image='M4 5h16v14H4ZM4 16l5-5 4 4 3-3 4 4M15 9h.01', trash='M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13', music='M9 18V6l10-2v12M9 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0ZM19 16a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z',
disk='M4 13h16v6H4ZM6 5h12l2 8H4ZM16 16h.01', net='M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18',
left='M15 5l-7 7 7 7', right='M9 5l7 7-7 7', up='M5 15l7-7 7 7', search='M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM16 16l5 5',
grid='M4 4h6v6H4ZM14 4h6v6h-6ZM4 14h6v6H4ZM14 14h6v6h-6Z', list='M4 6h16M4 12h16M4 18h16', minus='M6 12h12', square='M6 6h12v12H6Z', x='M6 6l12 12M18 6L6 18',
term='M3 5h18v14H3ZM7 9l3 3-3 3M12 15h5', code='M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16', globe='M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM3 12h18M12 3c4 5 4 13 0 18M12 3c-4 5-4 13 0 18',
palette='M12 3a9 9 0 1 0 0 18c2 0 2-2 1-3s0-3 2-3h3c2 0 3-1 3-3 0-5-4-9-9-9ZM7.500 12h.01M9.500 8h.01M14.500 8h.01', wifi='M3 9c5-5 13-5 18 0M6 13c3-3 9-3 12 0M9.500 16.500c1.500-1.500 3.500-1.500 5 0M12 20h.01',
bt='M7 8l10 8-5 4V4l5 4-10 8', moon='M20 14A8 8 0 1 1 10 4a7 7 0 0 0 10 10Z', bell='M6 17V11a6 6 0 0 1 12 0v6l2 1H4ZM10 21h4', sun='M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2',
vol='M4 9h4l5-4v14l-5-4H4ZM16 9c2 2 2 4 0 6M19 6c4 4 4 8 0 12', bat='M3 8h16v8H3ZM21 11v2M6 11v2M9 11v2M12 11v2', plane='M3 14l18-8-7 15-3-7Z', lock='M6 11h12v9H6ZM8 11V8a4 4 0 0 1 8 0v3', power='M12 3v9M7 6a8 8 0 1 0 10 0',
out='M10 4H5v16h5M14 8l4 4-4 4M18 12H9', gear='M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2 2M16.400 16.400l2 2M18.400 5.600l-2 2M7.600 16.400l-2 2', check='M5 12l5 5 9-10', prev='M18 6l-8 6 8 6ZM6 6v12', next='M6 6l8 6-8 6ZM18 6v12', pause='M8 5v14M16 5v14',
mail='M3 6h18v12H3ZM3 7l9 7 9-7', calc='M6 3h12v18H6ZM9 7h6M9 12h.01M12 12h.01M15 12h.01M9 16h.01M12 16h.01M15 16h.01', video='M4 5h16v14H4ZM10 9l5 3-5 3Z', plus='M12 5v14M5 12h14', arch='M5 3h14v18H5ZM12 3v3M12 8v2M12 12v2M10 16h4v3h-4Z', star='M12 4l2.500 5.200 5.500.800-4 4 1 5.700-5-2.700-5 2.700 1-5.700-4-4 5.500-.800Z')
def ic(n,s=16,st=''): return f'<svg aria-hidden="true" width="{s}" height="{s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex:none;{st}"><path d="{I[n]}"/></svg>'
def icv(p,s=16,st=''): return f'<svg aria-hidden="true" width="{s}" height="{s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex:none;{st}"><path d="{{{{{p}}}}}"/></svg>'
K='p op pc opc sc osc t tc otc bg low con high hst on ov out olv err lowest'.split()
P={'фіолетовий':['D0BCFF 381E72 4F378B EADDFF 4A4458 E8DEF8 EFB8C8 633B48 FFD8E4 141218 1D1B20 211F26 2B2930 36343B E6E0E9 CAC4D0 938F99 49454F F2B8B5 0F0D13','6750A4 FFFFFF EADDFF 21005D E8DEF8 1D192B 7D5260 FFD8E4 31111D FEF7FF F7F2FA F3EDF7 ECE6F0 E6E0E9 1D1B20 49454F 79747E CAC4D0 B3261E FFFFFF'],
'зелений':['9CD67D 0C3900 215106 B8F397 3F4A37 DAE7CD A0CFCF 1E4E4E BBEBEB 11140E 191D16 1D211A 282B24 33362E E1E4DA C3C8BB 8D9387 43483F FFB4AB 0C0F09','3A6A20 FFFFFF BCF39A 0A2100 DAE7CD 131F0D 386666 BBEBEB 002020 F8FAF0 F2F5EA ECEFE4 E6E9DF E1E4DA 191D16 43483F 73796E C3C8BB BA1A1A FFFFFF'],
'синій':['A0CAFD 003258 194975 D1E4FF 3B4858 D7E3F7 D6BEE4 523F5F F2DAFF 101418 191C20 1D2024 272A2F 32353A E1E2E8 C3C7CF 8D9199 43474E FFB4AB 0B0E13','36618E FFFFFF D1E4FF 001D36 D7E3F7 101C2B 6B5778 F2DAFF 251431 F8F9FF F2F3FA ECEEF4 E6E8EE E1E2E8 191C20 43474E 73777F C3C7CF BA1A1A FFFFFF']}
VARS=''.join(f'--{k}:{{{{c.{k}}}}};' for k in K)
CJS='const K='+json.dumps(K)+';const P='+json.dumps(P,ensure_ascii=False)+";const c={};P[seed][dark?0:1].split(' ').forEach((v,i)=>c[K[i]]='#'+v);"
CSS='''body{margin:0}
button,input{font:inherit;color:inherit;margin:0}
button{border:0;background:none;padding:0;cursor:pointer;display:flex;align-items:center;justify-content:center;box-sizing:border-box}
button:hover,.hov{box-shadow:inset 0 0 0 99px color-mix(in srgb,currentColor 9%,transparent)}
button:active,.act{box-shadow:inset 0 0 0 99px color-mix(in srgb,currentColor 18%,transparent)}
button:focus-visible,input:focus-visible,.foc{outline:2px solid var(--p);outline-offset:2px}
button:disabled{opacity:.38;cursor:default;box-shadow:none}
input[type=range]{accent-color:var(--p);height:24px;width:100%}
input[type=text]{border:0;background:none;outline-offset:0;min-width:0}
input::placeholder{color:var(--ov);opacity:1}'''
def page(title,body,js,props,w,h):
    return f'''<!doctype html>
<html lang="uk">
<head>
<meta charset="utf-8">
<title>{title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700&family=Roboto+Mono:wght@400;500&display=swap">
<style>
{CSS}
</style>
</helmet>
{body}
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{json.dumps({**props,"$preview":{"width":w,"height":h}},ensure_ascii=False)}'>
{js}
</script>
</body>
</html>
'''
B='<button aria-label="{l}" {e} style="width:24px;height:24px;border-radius:12px;{s}">{i}</button>'
def b(l,i,e='',s='',z=16): return B.format(l=l,i=ic(i,z),e=e,s=s)
def title(i,t,k): return f'''<div style="height:32px;flex:none;display:flex;align-items:center;gap:8px;padding:0 4px 0 12px"><span style="color:var(--p);display:flex">{ic(i)}</span><div style="flex:1;font-weight:500">{t}</div><div style="display:flex">{b('Згорнути','minus',f'onClick="{{{{{k}}}}}"')}{b('Розгорнути','square','',z=14)}{b('Закрити','x',f'onClick="{{{{{k}}}}}"','background:var(--hst)',14)}</div></div>'''
def win(k,x,y,w,h,inner): return f'''<sc-if value="{{{{show.{k}}}}}" hint-placeholder-val="{{{{ true }}}}"><section style="position:absolute;left:{x}px;top:{y}px;width:{w}px;height:{h}px;box-sizing:border-box;background:var(--low);border:1px solid var(--olv);border-radius:{{{{radius}}}}px;box-shadow:{{{{shadow}}}};overflow:hidden;display:flex;flex-direction:column">{inner}</section></sc-if>'''
sec=lambda t:f'<div style="font-size:12px;font-weight:500;color:var(--ov);padding:6px 10px 2px">{t}</div>'
place=f'''<button onClick="{{{{p.pick}}}}" aria-pressed="{{{{p.on}}}}" style="height:24px;width:100%;border-radius:12px;justify-content:flex-start;gap:8px;padding:0 10px;background:{{{{p.bg}}}};color:{{{{p.fg}}}}">{icv('p.d')}<span>{{{{p.n}}}}</span></button>'''
files=title('folder','{{place}} — Файли','hideFiles')+f'''
<div style="height:24px;flex:none;display:flex;padding:0 6px">{''.join(f'<button style="height:24px;padding:0 8px;border-radius:12px">{m}</button>' for m in ['Файл','Правка','Вигляд','Перехід','Закладки','Довідка'])}</div>
<div style="height:36px;flex:none;display:flex;align-items:center;gap:4px;padding:0 8px">{b('Назад','left')}<button aria-label="Вперед" disabled style="width:24px;height:24px;border-radius:12px">{ic('right')}</button>{b('Вгору','up')}{b('Домівка','home')}
<div style="flex:1;height:24px;margin:0 4px;border-radius:12px;background:var(--high);display:flex;align-items:center;padding:0 4px"><button style="height:24px;padding:0 8px;border-radius:12px;color:var(--ov)">volodymyr</button><span style="color:var(--ov);display:flex">{ic('right',12)}</span><button style="height:24px;padding:0 8px;border-radius:12px;font-weight:500">{{{{place}}}}</button></div>
<label style="width:168px;height:24px;border-radius:12px;background:var(--high);display:flex;align-items:center;gap:6px;padding:0 10px;box-sizing:border-box">{ic('search',14)}<input type="text" aria-label="Пошук файлів" placeholder="Пошук у теці" value="{{{{fq}}}}" onChange="{{{{setFq}}}}" style="width:120px"></label>
<div style="display:flex;border:1px solid var(--out);border-radius:13px;overflow:hidden"><button aria-label="Великі значки" onClick="{{{{asGrid}}}}" style="width:28px;height:24px;background:{{{{gridBg}}}}">{ic('grid',14)}</button><button aria-label="Компактний вигляд" onClick="{{{{asList}}}}" style="width:28px;height:24px;background:{{{{listBg}}}}">{ic('list',14)}</button></div></div>
<div style="flex:1;min-height:0;display:flex;gap:8px;padding:0 8px">
<nav aria-label="Місця" style="width:156px;flex:none">{sec('Місця')}<sc-for list="{{{{places}}}}" as="p" hint-placeholder-count="6">{place}</sc-for>{sec('Пристрої')}
<button style="height:24px;width:100%;border-radius:12px;justify-content:flex-start;gap:8px;padding:0 10px">{ic('disk')}Система</button><button style="height:24px;width:100%;border-radius:12px;justify-content:flex-start;gap:8px;padding:0 10px">{ic('disk')}<span style="flex:1;text-align:left">Флешка</span>{ic('up',12)}</button>{sec('Мережа')}<button style="height:24px;width:100%;border-radius:12px;justify-content:flex-start;gap:8px;padding:0 10px">{ic('net')}Огляд мережі</button></nav>
<div style="flex:1;min-width:0;background:var(--lowest);border-radius:12px;padding:8px;overflow:auto">
<sc-if value="{{{{isGrid}}}}" hint-placeholder-val="{{{{ true }}}}"><div style="display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:4px"><sc-for list="{{{{files}}}}" as="f" hint-placeholder-count="18"><button onClick="{{{{f.pick}}}}" aria-pressed="{{{{f.on}}}}" style="flex-direction:column;gap:6px;height:96px;border-radius:12px;background:{{{{f.bg}}}};color:{{{{f.fg}}}}"><svg aria-hidden="true" width="48" height="44" viewBox="0 0 48 44"><path d="{{{{f.shape}}}}" fill="{{{{f.c1}}}}"/><path d="{{{{f.over}}}}" fill="{{{{f.c2}}}}"/><g transform="translate(16 {{{{f.gy}}}}) scale(.67)" fill="none" stroke="{{{{f.ink}}}}" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"><path d="{{{{f.d}}}}"/></g></svg><span style="font-size:12px;max-width:92px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">{{{{f.n}}}}</span></button></sc-for></div></sc-if>
<sc-if value="{{{{isList}}}}" hint-placeholder-val="{{{{ false }}}}"><div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:0 4px"><sc-for list="{{{{files}}}}" as="f" hint-placeholder-count="18"><button onClick="{{{{f.pick}}}}" style="height:24px;border-radius:12px;justify-content:flex-start;gap:8px;padding:0 8px;background:{{{{f.bg}}}};color:{{{{f.fg}}}}">{icv('f.d')}<span>{{{{f.n}}}}</span></button></sc-for></div></sc-if>
</div></div>
<div style="height:28px;flex:none;display:flex;align-items:center;justify-content:space-between;padding:0 16px;font-size:12px;color:var(--ov)"><span>{{{{status}}}}</span><span>Вільно 214 ГБ</span></div>'''
term=title('term','Термінал — ~/projects/m3-theme','hideTerm')+'''
<div style="height:28px;flex:none;display:flex;align-items:center;gap:4px;padding:0 8px"><button style="height:24px;padding:0 12px;border-radius:12px;background:var(--sc);color:var(--osc);font-weight:500">m3-theme</button><button style="height:24px;padding:0 12px;border-radius:12px">сервер</button>'''+b('Нова вкладка','plus')+'''</div>
<div style="flex:1;margin:4px 8px 8px;background:var(--lowest);border-radius:12px;padding:10px 12px;font-family:'Roboto Mono',monospace;font-size:12px;line-height:18px;white-space:pre-wrap;overflow:hidden"><span style="color:var(--p)">volodymyr@mx</span> <span style="color:var(--t)">~/projects/m3-theme</span> $ npm run build
<span style="color:var(--ov)">&gt; m3-theme build
&gt; tsx src/build.ts --seed {{seedHex}}</span>

<span style="color:var(--p)">✓</span> палітра       22 ролі, {{modeName}}
<span style="color:var(--p)">✓</span> gtk-3.0       gtk.css
<span style="color:var(--p)">✓</span> gtk-4.0       gtk.css
<span style="color:var(--p)">✓</span> xfwm4         themerc, кнопки 24×24
<span style="color:var(--t)">!</span> контраст      перевірте disabled

<span style="color:var(--p)">volodymyr@mx</span> <span style="color:var(--t)">~/projects/m3-theme</span> $ <span style="display:inline-block;width:8px;height:14px;background:var(--p);vertical-align:-2px"></span></div>'''
_h,_t=term.split('white-space:pre-wrap;overflow:hidden">',1)
_t=_t[:-len('</div>')].replace('<span style="color:var(--ov)">&gt; m3-theme build\n','<span style="color:var(--ov)">&gt; m3-theme build</span>\n<span style="color:var(--ov)">')
term=_h+'white-space:pre-wrap;overflow:hidden">'+''.join(f'<div style="min-height:18px">{l}</div>' for l in _t.split('\n'))+'</div>'
look=title('palette','Вигляд','hideLook')+f'''
<div style="display:flex;padding:0 12px;border-bottom:1px solid var(--olv)"><sc-for list="{{{{tabs}}}}" as="t" hint-placeholder-count="3"><button onClick="{{{{t.pick}}}}" aria-pressed="{{{{t.on}}}}" style="flex:1;height:28px;border-bottom:3px solid {{{{t.line}}}};color:{{{{t.fg}}}};font-weight:500">{{{{t.n}}}}</button></sc-for></div>
<div style="flex:1;padding:10px 14px;display:flex;flex-direction:column;gap:6px">
<sc-if value="{{{{tab0}}}}" hint-placeholder-val="{{{{ true }}}}">
<div style="font-weight:500">Режим</div>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button onClick="{{{{goDark}}}}" style="height:48px;border-radius:12px;background:#1D1B20;color:#E6E0E9;gap:8px;border:2px solid {{{{darkRing}}}}">{ic('moon')}Темна</button><button onClick="{{{{goLight}}}}" style="height:48px;border-radius:12px;background:#F7F2FA;color:#1D1B20;gap:8px;border:2px solid {{{{lightRing}}}}">{ic('sun')}Світла</button></div>
<div style="font-weight:500;margin-top:4px">Колір-джерело</div>
<div style="display:flex;gap:8px"><sc-for list="{{{{seeds}}}}" as="s" hint-placeholder-count="3"><button onClick="{{{{s.pick}}}}" aria-pressed="{{{{s.on}}}}" style="flex:1;height:28px;gap:6px;border-radius:14px;border:1px solid {{{{s.ring}}}};font-size:12px"><span style="width:14px;height:14px;border-radius:7px;background:{{{{s.hex}}}}"></span>{{{{s.n}}}}</button></sc-for></div>
<label style="display:flex;align-items:center;gap:10px;margin-top:4px"><span style="width:104px;flex:none">Радіус вікон</span><input type="range" min="0" max="28" value="{{{{radius}}}}" onChange="{{{{setRadius}}}}"><span style="width:40px;flex:none;text-align:right">{{{{radius}}}} px</span></label>
<div style="display:flex;align-items:center;height:28px"><span style="flex:1">Тіні вікон</span><button role="switch" aria-label="Тіні вікон" aria-checked="{{{{shadowOn}}}}" onClick="{{{{flipShadow}}}}" style="width:44px;height:24px;border-radius:12px;background:{{{{swBg}}}};border:2px solid {{{{swLine}}}};justify-content:{{{{swPos}}}};padding:0 3px"><span style="width:14px;height:14px;border-radius:7px;background:{{{{swDot}}}}"></span></button></div>
</sc-if>
<sc-if value="{{{{tab1}}}}" hint-placeholder-val="{{{{ false }}}}"><div style="font-weight:500">Набір значків</div><div style="display:grid;grid-template-columns:repeat(6,1fr);gap:12px;padding:12px;border-radius:12px;background:var(--high);color:var(--p)">{''.join('<span style="display:flex;justify-content:center">'+ic(n,24)+'</span>' for n in ['folder','globe','term','music','image','gear','mail','calc','video','code','lock','star'])}</div><div style="color:var(--ov)">Штрих 2 px, сітка 24 px. Колір береться з палітри.</div></sc-if>
<sc-if value="{{{{tab2}}}}" hint-placeholder-val="{{{{ false }}}}"><div style="font-size:22px;line-height:28px">Roboto 22, заголовок</div><div style="font-size:14px;font-weight:500">Roboto 14, назва вікна</div><div>Roboto 13, основний текст</div><div style="font-size:12px;color:var(--ov)">Roboto 12, підписи</div><div style="font-family:'Roboto Mono',monospace;font-size:12px">Roboto Mono 12, термінал</div></sc-if>
</div>'''
card='background:var(--con);border:1px solid var(--olv);border-radius:16px;box-sizing:border-box;'
days=[(30,0)]+[(d,1) for d in range(1,32)]+[(d,0) for d in (1,2,3)]
def day(d,m):
    if m and d==21: return '<button aria-label="21 грудня, сьогодні" style="height:24px;border-radius:12px;background:var(--p);color:var(--op);font-weight:700">21</button>'
    return f'<button style="height:24px;border-radius:12px;{"" if m else "color:var(--ov)"}">{d}</button>'
def meter(n,v,t): return f'<div style="display:flex;flex-direction:column;gap:4px"><div style="display:flex;justify-content:space-between"><span>{n}</span><span style="color:var(--ov)">{t}</span></div><div style="height:4px;border-radius:2px;background:var(--hst)"><div style="width:{v}%;height:4px;border-radius:2px;background:var(--p)"></div></div></div>'
leftc=f'''<div style="position:absolute;left:32px;top:28px;width:240px;display:flex;flex-direction:column;gap:12px">
<div style="padding:0 4px"><div style="font-size:80px;line-height:84px;letter-spacing:-2px">22:24</div><div style="font-size:16px;color:var(--ov)">понеділок, 21 грудня</div></div>
<div style="{card}padding:12px"><div style="display:flex;align-items:center;margin-bottom:4px"><span style="flex:1;font-weight:500;padding-left:6px">Грудень 2026</span>{b('Попередній місяць','left')}{b('Наступний місяць','right')}</div><div style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));font-size:12px;text-align:center">{''.join(f'<span style="color:var(--ov);height:20px;line-height:20px">{d}</span>' for d in ['пн','вт','ср','чт','пт','сб','нд'])}{''.join(day(*d) for d in days)}</div></div>
<div style="{card}padding:14px 16px;display:flex;flex-direction:column;gap:10px"><div style="font-weight:500">Система</div>{meter('Процесор',18,'18%')}{meter("Пам'ять",41,'6,6 з 16 ГБ')}{meter('Диск',56,'272 з 486 ГБ')}{meter('Температура',52,'52 °C')}</div></div>'''
notif=f'''<sc-if value="{{{{notif}}}}" hint-placeholder-val="{{{{ true }}}}"><div role="status" style="position:absolute;right:16px;top:32px;width:304px;{card}padding:12px;box-shadow:0 4px 16px rgba(0,0,0,.25)"><div style="display:flex;gap:10px"><span style="width:32px;height:32px;border-radius:16px;background:var(--tc);color:var(--otc);display:flex;align-items:center;justify-content:center;flex:none">{ic('down')}</span><div style="flex:1"><div style="font-weight:500">Доступні оновлення</div><div style="color:var(--ov);margin-top:2px">12 пакунків, 148 МБ. Перезавантаження не потрібне.</div></div>{b('Закрити сповіщення','x','onClick="{{closeNotif}}"',z=14)}</div><div style="display:flex;justify-content:flex-end;gap:4px;margin-top:10px"><button onClick="{{{{closeNotif}}}}" style="height:24px;padding:0 12px;border-radius:12px;color:var(--p);font-weight:500">Пізніше</button><button onClick="{{{{closeNotif}}}}" style="height:24px;padding:0 12px;border-radius:12px;background:var(--p);color:var(--op);font-weight:500">Оновити</button></div></div></sc-if>'''
qs=f'''<sc-if value="{{{{qs}}}}" hint-placeholder-val="{{{{ true }}}}"><div style="position:absolute;right:16px;bottom:52px;width:304px;{card}padding:12px;box-shadow:0 8px 24px rgba(0,0,0,.3);display:flex;flex-direction:column;gap:10px">
<div style="display:flex;align-items:center;gap:4px"><span style="flex:1;font-weight:500">Швидкі налаштування</span>{b('Заблокувати','lock')}{b('Параметри','gear')}{b('Вимкнути','power','','color:var(--err)')}</div>
<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px"><sc-for list="{{{{toggles}}}}" as="t" hint-placeholder-count="6"><button onClick="{{{{t.flip}}}}" aria-pressed="{{{{t.on}}}}" style="height:36px;justify-content:flex-start;gap:10px;padding:0 12px;border-radius:{{{{t.r}}}};background:{{{{t.bg}}}};color:{{{{t.fg}}}}">{icv('t.d')}<span style="text-align:left;line-height:14px"><span style="display:block;font-weight:500">{{{{t.n}}}}</span><span style="display:block;font-size:11px">{{{{t.s}}}}</span></span></button></sc-for></div>
<label style="display:flex;align-items:center;gap:10px">{ic('vol')}<input type="range" aria-label="Гучність" min="0" max="100" value="{{{{vol}}}}" onChange="{{{{setVol}}}}"><span style="width:34px;text-align:right">{{{{vol}}}}%</span></label>
<label style="display:flex;align-items:center;gap:10px">{ic('sun')}<input type="range" aria-label="Яскравість" min="5" max="100" value="{{{{bri}}}}" onChange="{{{{setBri}}}}"><span style="width:34px;text-align:right">{{{{bri}}}}%</span></label>
<div style="background:var(--tc);color:var(--otc);border-radius:12px;padding:10px;display:flex;align-items:center;gap:10px"><svg aria-hidden="true" width="44" height="44" viewBox="0 0 44 44" style="flex:none"><rect width="44" height="44" rx="8" fill="var(--t)"/><circle cx="22" cy="22" r="13" fill="var(--tc)"/><circle cx="22" cy="22" r="4" fill="var(--t)"/></svg><div style="flex:1;min-width:0"><div style="font-weight:500">Назва треку</div><div style="font-size:12px">Виконавець</div></div><div style="display:flex;gap:2px">{b('Попередній трек','prev')}{b('Пауза','pause','','background:var(--otc);color:var(--tc)')}{b('Наступний трек','next')}</div></div>
<div style="display:flex;align-items:center;gap:8px;font-size:12px;color:var(--ov)">{ic('bat')}<span style="flex:1">82%, близько 3 год</span><span>Збалансований</span></div></div></sc-if>'''
menu=f'''<sc-if value="{{{{menu}}}}" hint-placeholder-val="{{{{ false }}}}"><div style="position:absolute;left:8px;bottom:48px;width:500px;height:440px;background:var(--con);border:1px solid var(--olv);border-radius:20px;box-sizing:border-box;box-shadow:0 8px 32px rgba(0,0,0,.35);padding:12px;display:flex;flex-direction:column;gap:10px">
<label style="height:32px;border-radius:16px;background:var(--hst);display:flex;align-items:center;gap:8px;padding:0 12px">{ic('search')}<input type="text" aria-label="Пошук програм" placeholder="Пошук програм" value="{{{{q}}}}" onChange="{{{{setQ}}}}" style="flex:1;height:24px"></label>
<div style="flex:1;min-height:0;display:flex;gap:10px"><div style="width:150px;flex:none"><sc-for list="{{{{cats}}}}" as="p" hint-placeholder-count="7">{place}</sc-for></div>
<div style="flex:1;overflow:auto;background:var(--low);border-radius:12px;padding:6px"><sc-for list="{{{{apps}}}}" as="a" hint-placeholder-count="8"><button onClick="{{{{a.go}}}}" style="width:100%;height:38px;border-radius:10px;justify-content:flex-start;gap:10px;padding:0 8px"><span style="width:28px;height:28px;border-radius:9px;background:var(--pc);color:var(--opc);display:flex;align-items:center;justify-content:center;flex:none">{icv('a.d')}</span><span style="text-align:left;line-height:15px"><span style="display:block;font-weight:500">{{{{a.n}}}}</span><span style="display:block;font-size:11px;color:var(--ov)">{{{{a.s}}}}</span></span></button></sc-for><sc-if value="{{{{none}}}}" hint-placeholder-val="{{{{ false }}}}"><div style="padding:24px;text-align:center;color:var(--ov)">Нічого не знайдено</div></sc-if></div></div>
<div style="display:flex;align-items:center;gap:8px;border-top:1px solid var(--olv);padding-top:10px"><span style="width:28px;height:28px;border-radius:14px;background:var(--p);color:var(--op);display:flex;align-items:center;justify-content:center;font-weight:700">В</span><span style="flex:1;font-weight:500">Volodymyr</span>{b('Параметри','gear')}{b('Заблокувати','lock')}{b('Вийти','out')}{b('Вимкнути','power','','color:var(--err)')}</div></div></sc-if>'''
panel=f'''<div style="position:absolute;left:8px;right:8px;bottom:8px;height:32px;border-radius:16px;box-sizing:border-box;background:var(--con);border:1px solid var(--olv);display:flex;align-items:center;gap:8px;padding:0 3px">
<button onClick="{{{{flipMenu}}}}" aria-expanded="{{{{menu}}}}" style="height:24px;padding:0 12px 0 8px;gap:6px;border-radius:12px;background:var(--p);color:var(--op);font-weight:500">{ic('grid',14)}Меню</button>
<div style="display:flex;gap:2px"><sc-for list="{{{{spaces}}}}" as="w" hint-placeholder-count="4"><button aria-label="Робочий простір {{{{w.n}}}}" aria-pressed="{{{{w.on}}}}" onClick="{{{{w.pick}}}}" style="width:24px;height:24px;border-radius:12px;background:{{{{w.bg}}}};color:{{{{w.fg}}}};font-size:12px">{{{{w.n}}}}</button></sc-for></div>
<div style="flex:1;display:flex;justify-content:center;gap:4px"><sc-for list="{{{{tasks}}}}" as="t" hint-placeholder-count="5"><button onClick="{{{{t.flip}}}}" aria-pressed="{{{{t.on}}}}" style="height:24px;padding:0 12px 0 10px;gap:6px;border-radius:12px;background:{{{{t.bg}}}};color:{{{{t.fg}}}}">{icv('t.d',14)}{{{{t.n}}}}</button></sc-for></div>
<div style="display:flex;align-items:center;gap:2px"><button aria-label="Розкладка: українська" style="height:24px;padding:0 6px;border-radius:12px;font-size:12px;font-weight:500">УК</button>{b('Сповіщення','bell','onClick="{{flipNotif}}"')}<button aria-label="Швидкі налаштування" aria-expanded="{{{{qs}}}}" onClick="{{{{flipQs}}}}" style="height:24px;padding:0 10px;gap:8px;border-radius:12px;background:{{{{qsBg}}}};color:{{{{qsFg}}}}">{ic('wifi',14)}{ic('vol',14)}{ic('bat',16)}82%</button><button style="height:24px;padding:0 10px;border-radius:12px;font-weight:500">22:24</button></div></div>'''
wall='''<svg aria-hidden="true" width="1440" height="900" viewBox="0 0 1440 900" style="position:absolute;left:0;top:0"><rect width="1440" height="900" fill="var(--bg)"/><circle cx="1130" cy="210" r="400" fill="var(--pc)" opacity=".28"/><circle cx="1130" cy="210" r="270" fill="var(--pc)" opacity=".45"/><circle cx="1130" cy="210" r="150" fill="var(--pc)"/><path d="M0 560C200 470 360 600 560 540S900 420 1120 520 1340 560 1440 500V900H0Z" fill="var(--sc)" opacity=".55"/><path d="M0 660C240 560 460 720 760 620S1240 560 1440 640V900H0Z" fill="var(--tc)" opacity=".8"/><path d="M0 770C320 680 640 850 960 750S1320 730 1440 760V900H0Z" fill="var(--pc)"/></svg>'''
def root(w,h,inner,bg='bg'): return f'<div style="{VARS}width:{w}px;height:{h}px;position:relative;overflow:hidden;background:var(--{bg});color:var(--on);font-family:Roboto,sans-serif;font-size:13px;line-height:18px">{inner}</div>'
desk=root(1440,900,wall+leftc+win('files',300,32,804,476,files)+win('term',300,520,444,316,term)+win('look',756,520,348,316,look)+notif+qs+menu+panel)
def J(x): return json.dumps(x,ensure_ascii=False)
def deskjs(dark,seed,menu,qs): return '''class Component extends DCLogic {
state = { menu:%s, qs:%s, notif:true, place:'projects', sel:'m3-theme', view:'grid', fq:'', q:'', cat:'Усі', tab:0, radius:16, shadow:true, vol:65, bri:80, ws:1, show:{files:true,term:true,look:true}, tg:{wifi:true,bt:false,dnd:false,night:true,air:false} };
renderVals() {
const S=this.state, set=(o)=>this.setState(o);
const I=%s;
const dark=S.dark ?? this.props.dark ?? %s, seed=S.seed ?? this.props.seed ?? '%s';
%s
const on=(x)=>x?{bg:'var(--sc)',fg:'var(--osc)'}:{bg:'transparent',fg:'var(--on)'};
const places=[['Домівка','home'],['projects','folder'],['Документи','doc'],['Завантаження','down'],['Зображення','image'],['Музика','music'],['Смітник','trash']].map(([n,i])=>({n,d:I[i],on:S.place===n,...on(S.place===n),pick:()=>set({place:n,sel:'',fq:''})}));
const D={
'projects':['m3-theme/','event-app/','dynasty/','dotfiles/','scripts/','notes/','wallpapers/','archive/','package.json','build.ts','palette.ts','README.md','gtk.css','themerc','preview.png','icons.zip','demo.mp4','todo.txt'],
'Домівка':['projects/','Документи/','Завантаження/','Зображення/','Музика/','Відео/','.bashrc'],
'Документи':['Договори/','Рахунки/','нотатки.md','план.txt','звіт.pdf'],
'Завантаження':['icons.zip','шпалери.png','запис.mp4','звіт.pdf'],
'Зображення':['Знімки екрана/','Шпалери/','preview.png','схема.png'],
'Музика':['Альбоми/','трек-01.flac','трек-02.flac'],'Смітник':['старий.css']};
const kind=(n)=>n.endsWith('/')?'folder':/png$/.test(n)?'image':/zip$/.test(n)?'arch':/mp4$/.test(n)?'video':/flac$/.test(n)?'music':/(ts|css|json|rc)$/.test(n)?'code':'doc';
const files=D[S.place].filter((n)=>n.toLowerCase().includes(S.fq.toLowerCase())).map((raw)=>{const k=kind(raw),n=raw.replace('/',''),dir=k==='folder',o=S.sel===n;
const sp={'dotfiles':'gear','wallpapers':'image','scripts':'term','m3-theme':'palette','event-app':'globe','dynasty':'star','archive':'arch','notes':'doc','Музика':'music','Зображення':'image','Завантаження':'down','Документи':'doc','Відео':'video','Шпалери':'image'};
return {n,on:o,...on(o),d:dir?(sp[n]?I[sp[n]]:''):I[k],gy:dir?18:16,
shape:dir?'M2 9a5 5 0 0 1 5-5h11l5 5h18a5 5 0 0 1 5 5v5H2Z':'M9 5a4 4 0 0 1 4-4h15l11 11v27a4 4 0 0 1-4 4H13a4 4 0 0 1-4-4Z',
over:dir?'M2 14h44v23a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5Z':'M28 1l11 11h-8a3 3 0 0 1-3-3Z',
c1:dir?'color-mix(in srgb,var(--p) 65%%,var(--bg))':(k==='code'?'var(--pc)':k==='doc'?'var(--hst)':'var(--tc)'),c2:dir?'var(--p)':'var(--out)',ink:dir?'var(--op)':(k==='code'?'var(--opc)':k==='doc'?'var(--on)':'var(--otc)'),
pick:()=>set({sel:o?'':n})};});
const hex={'фіолетовий':'#6750A4','зелений':'#3A6A20','синій':'#36618E'};
const seeds=Object.keys(hex).map((n)=>({n,hex:hex[n],on:n===seed,ring:n===seed?'var(--p)':'var(--olv)',pick:()=>set({seed:n})}));
const tabs=['Стиль','Значки','Шрифти'].map((n,i)=>({n,on:S.tab===i,line:S.tab===i?'var(--p)':'transparent',fg:S.tab===i?'var(--p)':'var(--ov)',pick:()=>set({tab:i})}));
const tog=(id,n,i,a,z)=>{const o=S.tg[id];return {n,d:I[i],on:o,s:o?a:z,r:o?'18px':'10px',bg:o?'var(--p)':'var(--hst)',fg:o?'var(--op)':'var(--on)',flip:()=>set({tg:{...S.tg,[id]:!o}})}};
const toggles=[tog('wifi','Wi-Fi','wifi','Підключено','Вимкнено'),tog('bt','Bluetooth','bt','Увімкнено','Вимкнено'),tog('dnd','Не турбувати','bell','Увімкнено','Вимкнено'),tog('night','Нічне світло','moon','До 07:00','Вимкнено'),tog('air','Без мережі','plane','Увімкнено','Вимкнено'),
{n:'Темна тема',d:I.palette,on:dark,s:dark?'Увімкнено':'Вимкнено',r:dark?'18px':'10px',bg:dark?'var(--p)':'var(--hst)',fg:dark?'var(--op)':'var(--on)',flip:()=>set({dark:!dark})}];
const flip=(k)=>()=>set({show:{...S.show,[k]:!S.show[k]}});
const open=(k)=>()=>set({menu:false,...(k?{show:{...S.show,[k]:true}}:{})});
const tasks=[['files','Файли','folder'],['term','Термінал','term'],['look','Вигляд','palette']].map(([k,n,i])=>({n,d:I[i],on:S.show[k],...on(S.show[k]),flip:flip(k)}));
const cats=[['Усі','grid'],['Обране','star'],['Розробка','code'],['Інтернет','globe'],['Мультимедіа','music'],['Офіс','doc'],['Система','gear']].map(([n,i])=>({n,d:I[i],on:S.cat===n,...on(S.cat===n),pick:()=>set({cat:n})}));
const A=[['Файли','Керування файлами','folder','Система','files',1],['Термінал','Командний рядок','term','Розробка','term',1],['Браузер','Перегляд вебсторінок','globe','Інтернет','',1],['Редактор коду','Проєкти та файли','code','Розробка','',1],['Пошта','Листи й контакти','mail','Інтернет','',0],['Музика','Програвач','music','Мультимедіа','',0],['Відео','Програвач','video','Мультимедіа','',0],['Зображення','Перегляд фото','image','Мультимедіа','',0],['Калькулятор','Обчислення','calc','Офіс','',0],['Документи','Текстовий редактор','doc','Офіс','',0],['Вигляд','Теми, значки, шрифти','palette','Система','look',0],['Параметри','Налаштування системи','gear','Система','',0]];
const apps=A.filter((a)=>(S.q||S.cat==='Усі'||(S.cat==='Обране'?a[5]:a[3]===S.cat))&&a[0].toLowerCase().includes(S.q.toLowerCase())).map((a)=>({n:a[0],s:a[1],d:I[a[2]],go:open(a[4])}));
const s=S.shadow;
return {c,places,files,seeds,tabs,toggles,tasks,cats,apps,none:!apps.length,menu:S.menu,qs:S.qs,notif:S.notif,show:S.show,place:S.place,fq:S.fq,q:S.q,radius:S.radius,vol:S.vol,bri:S.bri,
isGrid:S.view==='grid',isList:S.view==='list',gridBg:S.view==='grid'?'var(--sc)':'transparent',listBg:S.view==='list'?'var(--sc)':'transparent',asGrid:()=>set({view:'grid'}),asList:()=>set({view:'list'}),
status:S.sel?'Вибрано: '+S.sel:'Елементів: '+files.length,seedHex:hex[seed],modeName:dark?'темна':'світла',
tab0:S.tab===0,tab1:S.tab===1,tab2:S.tab===2,goDark:()=>set({dark:true}),goLight:()=>set({dark:false}),darkRing:dark?'var(--p)':'transparent',lightRing:dark?'transparent':'var(--p)',
shadow:s?'0 8px 28px rgba(0,0,0,.32)':'none',shadowOn:s,flipShadow:()=>set({shadow:!s}),swBg:s?'var(--p)':'var(--hst)',swLine:s?'var(--p)':'var(--out)',swPos:s?'flex-end':'flex-start',swDot:s?'var(--op)':'var(--out)',
spaces:[1,2,3,4].map((n)=>({n,on:S.ws===n,...on(S.ws===n),pick:()=>set({ws:n})})),qsBg:S.qs?'var(--sc)':'var(--high)',qsFg:S.qs?'var(--osc)':'var(--on)',
flipMenu:()=>set({menu:!S.menu}),flipQs:()=>set({qs:!S.qs}),flipNotif:()=>set({notif:!S.notif}),closeNotif:()=>set({notif:false}),
hideFiles:flip('files'),hideTerm:flip('term'),hideLook:flip('look'),
setFq:(e)=>set({fq:e.target.value}),setQ:(e)=>set({q:e.target.value}),setRadius:(e)=>set({radius:+e.target.value}),setVol:(e)=>set({vol:+e.target.value}),setBri:(e)=>set({bri:+e.target.value})};
}
}''' % (J(menu),J(qs),J(I),J(dark),seed,CJS)
def props(d,s): return {"dark":{"editor":"boolean","default":d},"seed":{"editor":"enum","options":list(P),"default":s}}
open(O+'Main.dc.html','w').write(page('Робочий стіл',desk,deskjs(True,'фіолетовий',False,True),props(True,'фіолетовий'),1440,900))
open(O+'Menu.dc.html','w').write(page('Світла тема з меню',desk,deskjs(False,'синій',True,False),props(False,'синій'),1440,900))
# ---- widget states
ST=[('Звичайний','',''),('Наведення','hov',''),('Натискання','act',''),('Фокус','foc',''),('Вимкнений','','disabled')]
def row(n,f): return f'<div style="display:grid;grid-template-columns:112px repeat(5,minmax(0,1fr));align-items:center;min-height:36px"><span>{n}</span>'+''.join(f'<div>{f(c,d)}</div>' for _,c,d in ST)+'</div>'
def btn(st): return lambda c,d:f'<button class="{c}" {d} style="height:24px;padding:0 12px;border-radius:12px;font-weight:500;{st}">Кнопка</button>'
def entry(c,d): return f'<input type="text" class="{c}" {d} aria-label="Поле" value="Текст" style="width:84px;height:24px;box-sizing:border-box;padding:0 10px;border-radius:8px;background:var(--hst);{"opacity:.38" if d else ""}">'
def chk(c,d): return f'<button role="checkbox" aria-checked="true" aria-label="Прапорець" class="{c}" {d} style="width:24px;height:24px;border-radius:12px"><span style="width:16px;height:16px;border-radius:4px;background:var(--p);color:var(--op);display:flex;align-items:center;justify-content:center">{ic("check",12)}</span></button>'
def rad(c,d): return f'<button role="radio" aria-checked="true" aria-label="Перемикач" class="{c}" {d} style="width:24px;height:24px;border-radius:12px"><span style="width:16px;height:16px;border-radius:8px;border:2px solid var(--p);box-sizing:border-box;display:flex;align-items:center;justify-content:center"><span style="width:8px;height:8px;border-radius:4px;background:var(--p)"></span></span></button>'
def sw(c,d): return f'<button role="switch" aria-checked="true" aria-label="Тумблер" class="{c}" {d} style="width:44px;height:24px;border-radius:12px;background:var(--p);justify-content:flex-end;padding:0 4px"><span style="width:16px;height:16px;border-radius:8px;background:var(--op)"></span></button>'
def icob(c,d): return f'<button aria-label="Параметри" class="{c}" {d} style="width:24px;height:24px;border-radius:12px;color:var(--p)">{ic("gear")}</button>'
def box(t,i,x=''): return f'<section style="background:var(--low);border:1px solid var(--olv);border-radius:16px;padding:20px;{x}"><h2 style="margin:0 0 12px;font-size:16px;line-height:22px;font-weight:500">{t}</h2>{i}</section>'
head='<div style="display:grid;grid-template-columns:112px repeat(5,minmax(0,1fr));color:var(--ov);font-size:12px;height:24px"><span></span>'+''.join(f'<span>{n}</span>' for n,_,_ in ST)+'</div>'
states=head+row('Основна',btn('background:var(--p);color:var(--op)'))+row('Тональна',btn('background:var(--sc);color:var(--osc)'))+row('Контурна',btn('border:1px solid var(--out);color:var(--p)'))+row('Текстова',btn('color:var(--p)'))+row('Небезпечна',btn('background:var(--err);color:var(--bg)'))+row('Значок',icob)+row('Поле',entry)+row('Прапорець',chk)+row('Перемикач',rad)+row('Тумблер',sw)
mi=lambda i,t,k='',x='':f'<button class="{x}" style="width:100%;height:24px;border-radius:8px;justify-content:flex-start;gap:8px;padding:0 8px">{ic(i,14)}<span style="flex:1;text-align:left">{t}</span><span style="color:var(--ov);font-size:12px">{k}</span></button>'
ctx=f'<div style="background:var(--con);border:1px solid var(--olv);border-radius:12px;padding:6px;box-shadow:0 4px 16px rgba(0,0,0,.25)">{mi("folder","Відкрити","Enter","hov")}{mi("term","Відкрити в терміналі")}<div style="height:1px;background:var(--olv);margin:5px 8px"></div>{mi("doc","Копіювати","Ctrl+C")}{mi("arch","Стиснути…")}<div style="height:1px;background:var(--olv);margin:5px 8px"></div><div style="color:var(--err)">{mi("trash","У смітник","Del")}</div></div>'
dlg='<div style="background:var(--high);border-radius:20px;padding:18px"><div style="font-size:16px;font-weight:500">Видалити 3 файли?</div><div style="color:var(--ov);margin:6px 0 16px">Їх не можна буде відновити.</div><div style="display:flex;justify-content:flex-end;gap:6px"><button style="height:24px;padding:0 12px;border-radius:12px;color:var(--p);font-weight:500">Скасувати</button><button style="height:24px;padding:0 12px;border-radius:12px;background:var(--err);color:var(--bg);font-weight:500">Видалити</button></div></div>'
def tb(t,o): return f'<div style="height:32px;border-radius:12px 12px 0 0;border:1px solid var(--olv);background:var(--{"con" if o else "bg"});color:var(--{"on" if o else "ov"});display:flex;align-items:center;padding:0 4px 0 12px"><span style="flex:1;font-weight:500">{t}</span>{b("Згорнути","minus")}{b("Розгорнути","square",z=14)}{b("Закрити","x","","background:var(--hst)" if o else "",14)}</div>'
prog='<div style="display:flex;flex-direction:column;gap:12px"><label style="display:flex;align-items:center;gap:12px"><span style="width:80px;flex:none">Повзунок</span><input type="range" value="60"></label><div style="display:flex;align-items:center;gap:12px"><span style="width:80px;flex:none">Прогрес</span><div role="progressbar" aria-label="Прогрес" aria-valuenow="45" style="flex:1;height:4px;border-radius:2px;background:var(--hst)"><div style="width:45%;height:4px;border-radius:2px;background:var(--p)"></div></div></div><div style="display:flex;align-items:center;gap:12px"><span style="width:80px;flex:none">Прокрутка</span><div style="flex:1;height:8px;border-radius:4px;background:var(--con)"><div style="margin-left:20%;width:35%;height:8px;border-radius:4px;background:var(--out)"></div></div></div><div style="display:flex;align-items:center;gap:12px"><span style="width:80px;flex:none">Підказка</span><span style="background:var(--on);color:var(--bg);border-radius:6px;padding:3px 8px;font-size:12px">Нова тека, Ctrl+Shift+N</span></div></div>'
roles=[('p','op','primary'),('pc','opc','primary container'),('sc','osc','secondary container'),('tc','otc','tertiary container'),('err','bg','error'),('lowest','on','surface lowest'),('low','on','surface low'),('con','on','surface container'),('high','on','surface high'),('hst','on','surface highest')]
pal='<div style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px">'+''.join(f'<div style="background:var(--{a});color:var(--{o});border:1px solid var(--olv);border-radius:12px;height:64px;padding:8px 10px;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-between;font-size:12px;line-height:15px"><span style="font-weight:500">{n}</span><span>{{{{c.{a}}}}}</span></div>' for a,o,n in roles)+'</div>'
comp=root(1440,900,f'''<div style="padding:40px;display:flex;flex-direction:column;gap:20px"><div><h1 style="margin:0;font-size:32px;line-height:40px;font-weight:400">Віджети теми</h1><div style="font-size:14px;color:var(--ov)">Клікабельна зона від 24×24 px</div></div>
<div style="display:grid;grid-template-columns:760px minmax(0,1fr);gap:20px;align-items:start"><div style="display:flex;flex-direction:column;gap:20px">{box('Стани',states)}{box('Ролі кольорів',pal)}</div>
<div style="display:flex;flex-direction:column;gap:20px"><div style="display:grid;grid-template-columns:1fr 1fr;gap:20px">{box('Контекстне меню',ctx)}{box('Діалог',dlg)}</div>{box('Рамка вікна',f'<div style="display:flex;flex-direction:column;gap:10px">{tb("Активне вікно",1)}{tb("Неактивне вікно",0)}</div>')}{box('Індикатори',prog)}</div></div></div>''')
cjs="class Component extends DCLogic {\nrenderVals() {\nconst dark=this.props.dark ?? true, seed=this.props.seed ?? 'фіолетовий';\n"+CJS+"\nreturn {c};\n}\n}"
open(O+'Widgets.dc.html','w').write(page('Віджети теми',comp,cjs,props(True,'фіолетовий'),1440,900))
ix=json.load(open(O+'canvas.json'))
ix['boards']={f:{"x":0,"y":y,"w":1440,"h":900,"title":t,**({"is_interactive":True} if f!='Widgets.dc.html' else {})} for f,y,t in [('Main.dc.html',0,'Робочий стіл'),('Menu.dc.html',1020,'Світла тема, відкрите меню'),('Widgets.dc.html',2040,'Віджети та стани')]}
ix['order']=list(ix['boards']); ix['launch']={"view":"canvas"}
json.dump(ix,open(O+'canvas.json','w'),ensure_ascii=False)
