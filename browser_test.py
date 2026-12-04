import subprocess,time,json,sys,random
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(['python3','-m','http.server','8765'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
URL='http://localhost:8765/index.html';out=[];random.seed(7)
def P(*a):
    print(*a);sys.stdout.flush()
VP=[('desktop 1280x800',1280,800),('phone portrait 390x844',390,844),('phone landscape 844x390',844,390),('tablet portrait 768x1024',768,1024),('tablet landscape 1024x768',1024,768)]
with sync_playwright() as p:
    b=p.chromium.launch()
    for name,w,h in VP:
        ctx=b.new_context(viewport={'width':w,'height':h},has_touch=(w<900),is_mobile=(w<900));pg=ctx.new_page();errs=[]
        pg.on('pageerror',lambda e:errs.append('pageerror '+str(e)));pg.on('console',lambda m:errs.append('console '+m.text) if m.type=='error' else None)
        pg.add_init_script("if(!localStorage.getItem('pt_play'))localStorage.setItem('pt_play',JSON.stringify({n:6,stack:100,sb:50,bb:100,ante:0,style:'mix',diff:'med',speed:250}))")
        pg.goto(URL);pg.wait_for_selector('#acts .act');P('==',name)
        ov=lambda:pg.evaluate("document.documentElement.scrollWidth>innerWidth+1||document.body.scrollWidth>innerWidth+1")
        P(' train: overflowX=',ov(),' actions visible:',pg.evaluate("(()=>{var r=document.querySelector('#acts').getBoundingClientRect();return r.bottom<=innerHeight&&r.top>=0})()"),' next visible:',pg.evaluate("(()=>{var r=document.querySelector('#next').getBoundingClientRect();return r.bottom<=innerHeight})()"))
        pg.click('#acts .act.raise');pg.click('#next')
        pg.click('nav [data-v=charts]');pg.wait_for_selector('#grid .cell');P(' charts: overflowX=',ov())
        pg.click('nav [data-v=stats]');P(' stats: overflowX=',ov())
        pg.click('nav [data-v=play]');pg.wait_for_selector('#pTbl .seat')
        P(' play: seats=',pg.locator('#pTbl .seat').count(),' overflowX=',ov())
        for _ in range(12):
            pg.wait_for_function("document.querySelector('#pActs .act')||!document.querySelector('#pNext').disabled",timeout=15000)
            if pg.locator('#pActs .act').count():break
            pg.click('#pNext')
        def vis(sel):return pg.evaluate("(s)=>{var e=document.querySelector(s);if(!e)return null;var r=e.getBoundingClientRect();return [Math.round(r.top),Math.round(r.bottom),innerHeight]}",sel)
        P(' play layout acts/next/tbl [top,bottom,vh]:',vis('#pActs'),vis('#pNext'),vis('#pTbl'))
        pg.screenshot(path=f'shot_{w}x{h}.png')
        done=0;allin=0;guard=0
        while done<12 and guard<400:
            guard+=1
            if pg.locator('#pNext').is_visible() and pg.is_enabled('#pNext'):
                done+=1;pg.click('#pNext');pg.wait_for_timeout(120);continue
            if pg.locator('#pActs .act').count()==0:pg.wait_for_timeout(60);continue
            r=random.random();acts=pg.locator('#pActs .act')
            if pg.locator('#pRz.on').count() and r<.3:
                if r<.1:pg.click('#pRz [data-f="max"]');allin+=1
                elif r<.2:pg.click('#pRz [data-f=".75"]')
                else:
                    pg.fill('#pNum','7');pg.dispatch_event('#pNum','input');pg.dispatch_event('#pNum','change')
                pg.click('#pActs .act.raise')
            elif r<.4 and pg.locator('#pActs .fold').count():pg.click('#pActs .act.fold')
            else:pg.click('#pActs .act.call')
            pg.wait_for_timeout(40)
        hands=pg.evaluate("JSON.parse(localStorage.getItem('pt_hands')||'[]').length");bad=pg.evaluate("(()=>{var h=JSON.parse(localStorage.getItem('pt_hands')||'[]');return h.filter(function(x){return x.result.net.reduce(function(a,b){return a+b},0)!==0}).length})()")
        P(' played hands:',done,'saved:',hands,'all-in clicks:',allin,'nonzero-sum hands:',bad)
        import re,os
        pg.click('#pHist');pg.wait_for_selector('#hmodal.on .opt');nopt=pg.locator('#hmodal .opt').count()
        pg.click('#hmodal .opt >> nth=0');pg.wait_for_selector('#hPrev');tot=int(re.search(r'/ (\d+)',pg.inner_text('#hmodal small')).group(1))
        for _ in range(tot):pg.click('#hNext')
        sub=pg.inner_text('#hmodal small');sheet_ok=pg.evaluate("(()=>{var s=document.querySelector('#hmodal .sheet');var r=s.getBoundingClientRect();return s.scrollWidth<=s.clientWidth+1&&r.right<=innerWidth+1&&r.left>=-1})()")
        P(' history: list items=',nopt,' replay steps=',tot,' result matches:', 'совпало' in sub,' sheet fits:',sheet_ok)
        pg.click('#hPrev');pg.click('#hB');pg.wait_for_selector('#hExp')
        with pg.expect_download() as dl:pg.click('#hExp')
        path=dl.value.path();data=json.load(open(path));P(' export hands:',len(data['hands']))
        pg.evaluate("localStorage.removeItem('pt_hands')");pg.click('#hX');pg.click('#pHist');pg.wait_for_selector('#hFile',state='attached');pg.set_input_files('#hFile',path);pg.wait_for_function("document.querySelector('#hSub').textContent.indexOf('импорт')>=0")
        P(' import:',pg.inner_text('#hSub'));pg.click('#hX')
        pg.click('#pGear');pg.select_option('#pcN','9');pg.select_option('#pcS','20');pg.click('#pGo');pg.wait_for_selector('#pTbl .seat')
        P(' settings 9 players seats=',pg.locator('#pTbl .seat').count(),'overflowX=',ov(),'modal closed:',not pg.locator('#pmodal.on').count());pg.screenshot(path=f'shot9_{w}x{h}.png')
        pg.click('nav [data-v=train]');pg.click('#gear');pg.select_option('#sOsz','3');pg.click('#fDone');pg.wait_for_timeout(100)
        pg.reload();pg.wait_for_selector('#acts .act')
        P(' persist after reload: pt_play n=',pg.evaluate("JSON.parse(localStorage.getItem('pt_play')).n"),'stack=',pg.evaluate("JSON.parse(localStorage.getItem('pt_play')).stack"),'osz=',pg.evaluate("JSON.parse(localStorage.getItem('pt_filter')).osz"),'hands kept=',pg.evaluate("JSON.parse(localStorage.getItem('pt_hands')||'[]').length"))
        pg.click('nav [data-v=play]');pg.click('#pHist');pg.wait_for_selector('#hmodal.on');P(' history after reload: items in storage=',pg.evaluate("JSON.parse(localStorage.getItem('pt_hands')).length"),'| list shows',pg.locator('#hmodal .opt').count());pg.click('#hX')
        pg.evaluate("localStorage.setItem('pt_hands','{bad');localStorage.setItem('pt_play','{bad')");pg.reload();pg.click('nav [data-v=play]');pg.wait_for_selector('#pTbl .seat');pg.click('#pHist');pg.wait_for_selector('#hmodal.on');P(' corrupted storage: app loads, history empty =',pg.locator('#hmodal .opt').count()==0);pg.click('#hX');pg.click('nav [data-v=train]')
        if w==1280:
            pg.evaluate("navigator.serviceWorker.ready.then(()=>1)");pg.wait_for_timeout(1500)
            P(' SW controller:',pg.evaluate("!!navigator.serviceWorker.controller"),' caches:',pg.evaluate("caches.keys()"))
            pg.reload();pg.wait_for_timeout(500);ctx.set_offline(True);pg.reload();pg.wait_for_selector('#acts .act',timeout=8000);print(' offline reload OK; play tab works:',end=' ')
            pg.click('nav [data-v=play]');pg.wait_for_selector('#pTbl .seat',timeout=5000);print('yes');ctx.set_offline(False)
        P(' errors:',errs if errs else 'none');ctx.close()
    b.close()
srv.terminate()
