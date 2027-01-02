import { pose, move, bearing, clamp } from './pose.js';

export function flight({ canvas, map, city, car, sound, id, inTown, toSouth, pieces, landmarks, skyline, traffic, people, stats, turn }) {
  const keys = new Set();
  // World systems read the same road, engine and dimension properties as a stationary car.
  const eye = Object.assign(Object.create(car), { pos: car.pos.clone(), v: 0, deck: 0 });
  const home = { x: car.x, z: car.z, h: 35, yaw: 0, pitch: -20 };
  const height = () => {
    const y = city.H(eye.x, eye.z);
    return Number.isFinite(y) ? y : 0;
  };
  let yaw = 0, pitch = -20, speed = 20, request = 0, waiting = false, last = 0, active = false;
  const here = () => ({ x: eye.x, z: eye.z, h: eye.pos.y - height(), yaw: bearing(yaw), pitch });
  const panel = document.createElement('aside');
  panel.id = 'fly';
  panel.innerHTML = `
    <style>
      #ui > :not(.map,.fold) {display:none!important}
      #fly {position:fixed;left:14px;top:14px;width:min(292px,90vw);max-height:92vh;overflow:auto;padding:14px;background:#111822ed;color:#f5f7fb;border:1px solid #ffffff30;border-radius:12px;font:13px/1.55 system-ui;box-shadow:0 6px 22px #0003}
      #fly header,#fly nav,#fly footer,#fly form,#fly section div {display:flex;align-items:center;gap:6px;margin:6px 0}
      #fly header,#fly footer {justify-content:space-between}
      #fly header {color:#ffd05c;letter-spacing:1px;font-weight:750;margin-top:0}
      #fly output {display:block;white-space:pre;font:13px/1.65 monospace;margin:8px 0;color:#e0e8f4}
      #fly button,#fly input {border:none;border-radius:6px;background:#344052;color:white;padding:7px;cursor:pointer;font:inherit;line-height:1.3}
      #fly button:hover {background:#50637e}
      #fly button[aria-pressed=true] {color:#92efcb;background:#17443c}
      #fly nav button,#fly input,#fly section div button:first-child {flex:1;min-width:0;overflow-wrap:anywhere}
      #fly input {background:#070c14;cursor:text}
      #fly small {color:#a6bad2;font-size:12px}
      #fly section {border-top:1px solid #ffffff38;padding-top:8px}
      #fly form {flex-wrap:wrap}
      #fly [hidden],#fly[hidden],body:has(.map.on) #fly {display:none}
    </style>
    <header>◉ FLY CAMERA <span></span></header>
    <output></output>
    <div id="fly-road" style="color:#ffd05c"></div>
    <nav><button data-a="roads">Ονόματα δρόμων · N</button></nav>
    <nav><button data-a="map">Χάρτης</button><button data-a="go">Μετάβαση</button><button data-a="save">Θέσεις</button></nav>
    <nav><button data-a="copy">Αντιγραφή θέσης</button></nav>
    <nav><button data-a="town"></button><button data-a="taxi"></button></nav>
    <section hidden></section>
    <footer><button data-a="help">Χειρισμός</button><button data-a="exit">Έξοδος ↗</button></footer>
    <small>Κλικ για πτήση · Esc για δείκτη · H απόκρυψη</small>`;
  const find = (s) => panel.querySelector(s), box = find('section'), note = find('small');
  const hint = note.textContent;
  let until = 0;
  function tell(text) {
    note.textContent = text;
    until = performance.now() + 3000;
  }
  function release() {
    keys.clear();
    if (document.pointerLockElement === canvas) document.exitPointerLock();
  }
  function close() {
    release();
    if (map.open) map.toggle(false);
    box.hidden = true;
    box.replaceChildren();
  }
  function open(html) {
    close();
    panel.hidden = box.hidden = false;
    box.innerHTML = html;
    box.querySelector('input')?.focus();
  }
  function place(p) {
    const { x, z } = inTown(p);
    yaw = p.yaw;
    pitch = p.pitch;
    Object.assign(eye, { x, z });
    eye.pos.set(x, height() + p.h, z);
  }
  async function jump(p) {
    close();
    const mine = ++request, to = inTown(p);
    waiting = true;
    try {
      await Promise.all([toSouth(to, () => request !== mine), pieces.stand(to), landmarks.stand(to, skyline)]);
      if (request !== mine) return;
      place(p);
      traffic.anew();
      people.anew();
      city.sx = NaN;
      if (to.x !== p.x || to.z !== p.z) tell('Μετάβαση στο όριο του χάρτη');
    } catch (e) {
      if (request === mine) tell('Αποτυχία φόρτωσης περιοχής');
      console.warn('fly', e);
    } finally {
      if (request === mine) waiting = false;
    }
  }

  const nav = map.nav, point = eye.pos.clone(), labels = document.createElement('div');
  labels.style.cssText = 'position:fixed;inset:0;pointer-events:none;overflow:hidden';
  const tags = Array.from({ length: 10 }, () => {
    const tag = document.createElement('span');
    tag.style.cssText = 'position:absolute;white-space:nowrap;translate:-50% -100%;background:#101820dc;border-radius:5px;padding:3px 7px;font:600 12px system-ui;color:white;border-bottom:2px solid #ffd05c';
    labels.append(tag);
    return tag;
  });
  let roads = false, streets = [], bounds;
  function refreshStreets() {
    const named = e => e.name && nav.names[e.name]?.[0];
    const near = nav.nearest(eye.x, eye.z, 80, named);
    find('#fly-road').textContent = near ? named(near.e) + ' · ' + Math.round(near.d) + ' m' : 'Δεν βρέθηκε κοντινή οδός';
    if (!roads) return;
    bounds = panel.getBoundingClientRect();
    const r = clamp(here().h * 2, 160, 400), { x, z } = eye, seen = new Set();
    streets = [];
    // The midpoint of a long street may be outside a close overhead view.
    if (near) streets.push({ name: named(near.e), x: near.x, y: city.H(near.x, near.z) + 1, z: near.z, d: near.d });
    for (const { e } of nav.hash.query(x - r, z - r, x + r, z + r)) {
      if (!named(e) || seen.has(e)) continue;
      seen.add(e);
      const [a, b] = nav.at(e, e.len / 2, 1), d = Math.hypot(a - x, b - z);
      if (d <= r) streets.push({ name: named(e), x: a, y: city.H(a, b) + 1, z: b, d });
    }
    streets.sort((a, b) => a.d - b.d);
  }
  function drawStreets(camera) {
    labels.hidden = !roads || panel.hidden || map.open || waiting;
    if (labels.hidden) return;
    const used = [];
    for (const s of streets) {
      point.set(s.x, s.y, s.z).project(camera);
      if (!(point.z > -1 && point.z < 1)) continue;
      const x = (1 + turn() * point.x) * innerWidth / 2;
      let y = (1 - point.y) * innerHeight / 2;
      if (x < bounds.right + 95 && y > bounds.bottom - 45) y = Math.max(y, bounds.bottom + 33);
      if (x < 95 || x > innerWidth - 95 || y < 32 || y > innerHeight || (x < bounds.right + 95 && y < bounds.bottom + 32)) continue;
      if (used.some(t => t.name === s.name || (Math.abs(t.x - x) < 190 && Math.abs(t.y - y) < 36))) continue;
      const tag = tags[used.length];
      tag.hidden = false;
      if (tag.textContent !== s.name) tag.textContent = s.name;
      tag.style.left = x + 'px';
      tag.style.top = y + 'px';
      used.push({ x, y, name: s.name });
      if (used.length === tags.length) break;
    }
    for (let i = used.length; i < tags.length; i++) tags[i].hidden = true;
  }

  const storage = 'tarifas-fly-' + id;
  let saved = [];
  try {
    saved = JSON.parse(localStorage.getItem(storage) || '[]').filter(p => typeof p?.name === 'string' && pose(p));
  } catch {}
  function store(list) {
    try {
      localStorage.setItem(storage, JSON.stringify(list));
      saved = list;
      actions.save();
    } catch { tell('Αδύνατη η αποθήκευση'); }
  }
  let town = true, taxi = false;
  function mix() {
    for (const [key, name, on] of [['town','Πόλη',town], ['taxi','Ταξί',taxi]]) {
      const button = find('[data-a=' + key + ']');
      button.textContent = name + (on ? ' · ON' : ' · OFF');
      button.setAttribute('aria-pressed', String(on));
    }
    if (!sound.ctx) return;
    sound.street.gain.setTargetAtTime(+town, sound.now, 0.03);
    sound.engine.all.gain.setTargetAtTime(+taxi, sound.now, 0.03);
  }
  function wake() {
    if (sound.ctx) return;
    sound.start();
    // Route the idle engine separately so muting the street leaves it audible.
    sound.engine.all.disconnect();
    sound.engine.all.gain.value = 0;
    sound.engine.all.connect(sound.master);
    mix();
  }
  const url = () => {
    const u = new URL(location.href);
    for (const key of Object.keys(home)) u.searchParams.delete(key);
    return u;
  };
  const actions = {
    map() {
      const was = map.open;
      close();
      if (was) return;
      map.view = { x: eye.x, z: eye.z, k: Math.min(innerWidth, innerHeight) / 4000 };
      map.toggle(true);
    },
    go() {
      open('X · Z · Ύψος από το έδαφος (m)<form>' + ['x','z','h'].map(k => `<input aria-label="${k}" type="number" step="any" required value="${here()[k].toFixed(2)}">`).join('') + '<button>Πάμε</button></form>');
      find('form').onsubmit = e => {
        e.preventDefault();
        const [x,z,h] = [...box.querySelectorAll('input')].map(i => i.valueAsNumber);
        const p = pose({ ...here(), x, z, h });
        if (p) jump(p);
      };
    },
    save() {
      open('<form><input required maxlength="70" placeholder="Όνομα θέσης"><button>Αποθήκευση</button></form>');
      const input = find('input');
      find('form').onsubmit = e => {
        e.preventDefault();
        if (input.value.trim()) store([...saved, { ...here(), name: input.value.trim() }]);
      };
      saved.forEach((p, i) => {
        const row = document.createElement('div');
        box.append(row);
        function button(label, click) {
          const b = document.createElement('button');
          b.textContent = label;
          b.onclick = click;
          row.append(b);
        }
        button(p.name, () => jump(pose(p)));
        button('Αλλαγή', () => {
          const name = prompt('Νέο όνομα', p.name)?.trim();
          if (name) store(saved.map(q => q === p ? { ...p, name } : q));
        });
        button('×', () => { if (confirm('Διαγραφή «' + p.name + '»;')) store(saved.filter((_, n) => n !== i)); });
      });
    },
    async copy() {
      const u = url();
      for (const [k,v] of Object.entries(here())) u.searchParams.set(k, String(+v.toFixed(3)));
      try { await navigator.clipboard.writeText(u.href); tell('Ο σύνδεσμος αντιγράφηκε'); }
      catch { prompt('Αντιγραφή θέσης', u.href); }
    },
    roads() {
      roads = !roads;
      find('[data-a=roads]').setAttribute('aria-pressed', String(roads));
      refreshStreets();
    },
    town() { town = !town; mix(); },
    taxi() { taxi = !taxi; mix(); },
    help() { open('WASD · κίνηση<br>Space / C · πάνω / κάτω<br>Shift / Ctrl · γρήγορα / αργά<br>Ροδέλα · ταχύτητα<br>M · χάρτης &nbsp; B · θέσεις<br>N · ονόματα δρόμων<br>T · κάτοψη &nbsp; R · αρχή<br>H · εμφάνιση / απόκρυψη<br>Esc · κλείσιμο / ελεύθερο ποντίκι'); },
    exit() { const u = url(); u.searchParams.delete('fly'); location.assign(u); },
  };
  panel.onclick = e => {
    if (e.target.dataset.a) {
      e.target.blur();
      actions[e.target.dataset.a]();
    }
  };
  function start() {
    active = true;
    document.body.append(labels, panel);
    mix();
    place(home);
    const p = pose(Object.fromEntries(new URLSearchParams(location.search)));
    if (p) jump(p);
    map.car = eye;
    map.guide = null;
    map.onInspect = (x,z) => jump({ ...here(), x, z });
    map.onOpen = release;
    addEventListener('pointerdown', wake, true);
    canvas.addEventListener('pointerdown', e => {
      e.stopImmediatePropagation();
      if (map.open || !box.hidden) return close();
      canvas.requestPointerLock?.()?.catch(() => tell('Σύρε το ποντίκι για περιστροφή'));
    }, true);
    addEventListener('mousemove', e => {
      if (document.pointerLockElement !== canvas && !(e.target === canvas && e.buttons === 1)) return;
      yaw = bearing(yaw + turn() * e.movementX * 0.13);
      pitch = clamp(pitch - e.movementY * 0.13, -90, 90);
    });
    canvas.addEventListener('wheel', e => {
      e.preventDefault();
      speed = clamp(speed * 1.25 ** -Math.sign(e.deltaY), 1, 200);
    }, { passive: false });
    addEventListener('blur', release);
    document.addEventListener('pointerlockchange', () => keys.clear());
    document.addEventListener('visibilitychange', release);
  }
  addEventListener('keydown', e => {
    e.stopImmediatePropagation();
    if (!active) return;
    wake();
    if (e.code === 'Escape') return close();
    if (e.target instanceof HTMLInputElement || e.altKey || e.metaKey) return;
    if (!/^(Key[WASDCMBHTRN]|Space|Shift(Left|Right)|Control(Left|Right))$/.test(e.code)) return;
    e.preventDefault();
    if (e.repeat) return;
    if (e.code === 'KeyM') return actions.map();
    if (map.open) return;
    if (e.code === 'KeyH') {
      if (!box.hidden) close();
      panel.hidden = !panel.hidden;
      return;
    }
    if (e.code === 'KeyB') return actions.save();
    if (!box.hidden) return;
    if (e.code === 'KeyN') return actions.roads();
    if (e.code === 'KeyT') pitch = -90;
    if (e.code === 'KeyR') return jump(home);
    keys.add(e.code);
  }, true);
  addEventListener('keyup', e => keys.delete(e.code), true);

  function update(dt, now, camera) {
    const rate = speed * (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 5 : keys.has('ControlLeft') || keys.has('ControlRight') ? 0.2 : 1);
    if (!waiting && keys.size) {
      move(eye.pos, keys, yaw, rate * dt);
      const { x,z } = inTown(eye.pos);
      eye.x = eye.pos.x = x;
      eye.z = eye.pos.z = z;
    }
    eye.pos.y = Math.max(eye.pos.y, height() + 1.5);
    eye.h = eye.gaze = (yaw - 90) * Math.PI / 180;
    camera.position.copy(eye.pos);
    camera.rotation.set(pitch * Math.PI / 180, -yaw * Math.PI / 180, 0, 'YXZ');
    camera.updateMatrixWorld();
    if (sound.ctx) sound.update(eye, 0, 0, 0);
    if (now - last > 120) {
      last = now;
      refreshStreets();
      find('span').textContent = Math.round(1000 / stats.ms) + ' FPS';
      find('output').textContent = `X ${eye.x.toFixed(1)}  Z ${eye.z.toFixed(1)}  Y ${eye.pos.y.toFixed(1)}\nΎψος +${here().h.toFixed(1)} m   ${rate.toFixed(1)} m/s   ${Math.round(yaw)}°`;
      if (now > until) note.textContent = waiting || city.pending > 2 ? 'Φόρτωση περιοχής…' : hint;
    }
    drawStreets(camera);
    return eye;
  }
  return { start, update, eye, get waiting() { return waiting; } };
}
