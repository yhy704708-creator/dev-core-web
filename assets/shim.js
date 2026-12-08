
      try { localStorage.setItem('__probe_devcore','1'); localStorage.removeItem('__probe_devcore'); }
      catch(e) { const makeStorage = () => { const m = new Map(); return {getItem:k => m.has(String(k)) ? m.get(String(k)) : null, setItem:(k,v) => m.set(String(k),String(v)), removeItem:k => m.delete(String(k)), clear:() => m.clear(), key:i => Array.from(m.keys())[i] || null, get length(){return m.size}}; }; try { Object.defineProperty(window,'localStorage',{value:makeStorage()}); Object.defineProperty(window,'sessionStorage',{value:makeStorage()}); } catch(_) {} }
    