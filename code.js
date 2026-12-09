// CoreCode 1.0 — عرض وتلوين وتعديل ومعاينة ملفات البرمجة.
// مكتبة واحدة، من غير أي اعتماد خارجي، بتشتغل في أي موقع.
//   CoreCode.detect('app.py')                 -> 'py'
//   CoreCode.highlight(code, 'py')            -> HTML ملوّن
//   CoreCode.viewer(el, { code, lang })       -> عرض نصي
//   CoreCode.editor(el, { code, lang })       -> محرر بأرقام أسطر
//   CoreCode.preview(el, { code, lang })      -> معاينة حقيقية أو محاكاة
//   CoreCode.run(code, 'php')                 -> { ok, out: [{type, text}] }
//   CoreCode.mount(el, { code, lang, title }) -> المحرر الكامل بثلاث تبويبات
(function () {
  'use strict';

  var VERSION = '1.0';

  // ---------------------------------------------------------------- اللغات
  var LANGS = {
    html:  { name: 'HTML',       family: 'markup', engine: 'html',   ext: ['html', 'htm'] },
    vue:   { name: 'Vue',        family: 'markup', engine: 'html',   ext: ['vue'] },
    xml:   { name: 'XML',        family: 'markup', engine: 'xml',    ext: ['xml', 'svg', 'rss', 'atom'] },
    css:   { name: 'CSS',        family: 'css',    engine: 'css',    ext: ['css', 'scss', 'less'] },
    js:    { name: 'JavaScript', family: 'js',     engine: 'js',     ext: ['js', 'mjs', 'cjs', 'jsx'] },
    ts:    { name: 'TypeScript', family: 'js',     engine: 'js',     ext: ['ts', 'tsx'] },
    json:  { name: 'JSON',       family: 'json',   engine: 'json',   ext: ['json'] },
    php:   { name: 'PHP',        family: 'php',    engine: 'php',    ext: ['php', 'phtml'] },
    py:    { name: 'Python',     family: 'python', engine: 'python', ext: ['py', 'pyw'] },
    rb:    { name: 'Ruby',       family: 'python', engine: 'python', ext: ['rb'] },
    lua:   { name: 'Lua',        family: 'python', engine: 'python', ext: ['lua'] },
    c:     { name: 'C',          family: 'c',      engine: 'c',      ext: ['c', 'h'] },
    cpp:   { name: 'C++',        family: 'c',      engine: 'c',      ext: ['cpp', 'cc', 'cxx', 'hpp', 'hxx'] },
    cs:    { name: 'C#',         family: 'c',      engine: 'c',      ext: ['cs'] },
    java:  { name: 'Java',       family: 'c',      engine: 'c',      ext: ['java'] },
    go:    { name: 'Go',         family: 'c',      engine: 'c',      ext: ['go'] },
    rs:    { name: 'Rust',       family: 'c',      engine: 'c',      ext: ['rs'] },
    kt:    { name: 'Kotlin',     family: 'c',      engine: 'c',      ext: ['kt', 'kts'] },
    swift: { name: 'Swift',      family: 'c',      engine: 'c',      ext: ['swift'] },
    dart:  { name: 'Dart',       family: 'c',      engine: 'c',      ext: ['dart'] },
    sql:   { name: 'SQL',        family: 'sql',    engine: 'sql',    ext: ['sql'] },
    sh:    { name: 'Shell',      family: 'shell',  engine: 'shell',  ext: ['sh', 'bash', 'zsh'] },
    yml:   { name: 'YAML',       family: 'data',   engine: 'data',   ext: ['yml', 'yaml', 'toml', 'ini', 'conf', 'env'] },
    text:  { name: 'نص',         family: 'text',   engine: 'text',   ext: ['txt', 'md', 'log'] }
  };

  var EXT_TO_LANG = {};
  Object.keys(LANGS).forEach(function (key) {
    (LANGS[key].ext || []).forEach(function (ext) { EXT_TO_LANG[ext] = key; });
  });

  function detect(name) {
    var ext = String(name || '').split('.').pop().toLowerCase();
    return EXT_TO_LANG[ext] || 'text';
  }
  function langInfo(key) { return LANGS[key] || LANGS.text; }
  function extOf(key) { var l = langInfo(key); return (l.ext && l.ext[0]) || 'txt'; }

  // -------------------------------------------------------------- التلوين
  var esc = function (v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  var KW_JS = 'const|let|var|function|return|if|else|for|while|do|switch|case|default|break|continue|new|class|extends|super|this|typeof|instanceof|try|catch|finally|throw|async|await|import|export|from|of|in|void|yield|static|delete';
  var KW_C = 'int|float|double|char|void|long|short|unsigned|signed|bool|boolean|string|String|byte|decimal|auto|var|object|dynamic|struct|class|enum|union|using|namespace|template|typename|vector|map|list|public|private|protected|static|final|const|readonly|return|if|else|for|while|do|switch|case|break|continue|try|catch|finally|throw|new|delete|import|package|extends|implements|interface|abstract|override|virtual|include|define|sizeof|print|println|printf|scanf|main|std|cout|cin|endl|true|false|null|nil|None|async|await|func|fn|pub|impl|match|mut|let|in|defer|go|chan|type';
  var KW_PY = 'def|class|return|if|elif|else|for|while|in|not|and|or|import|from|as|pass|break|continue|lambda|with|try|except|finally|raise|global|nonlocal|assert|del|is|yield|None|True|False|print|len|range|str|int|float|abs|round|sum|min|max|sorted|enumerate|input';
  var KW_PHP = 'echo|print|print_r|var_dump|function|return|if|else|elseif|foreach|for|while|do|switch|case|break|continue|class|new|public|private|protected|static|use|namespace|include|require|include_once|require_once|array|true|false|null|and|or|not|as|try|catch|finally|throw|global|isset|empty|die|exit';
  var KW_SQL = 'select|from|where|insert|into|values|update|set|delete|create|table|drop|alter|add|primary|key|foreign|references|join|left|right|inner|outer|on|group|by|order|having|limit|offset|and|or|not|null|as|distinct|count|sum|avg|min|max|like|between|union|all|case|when|then|end|desc|asc|exists|if';

  function words(list) { return new RegExp('\\b(?:' + list + ')\\b', 'y'); }

  function rules(lang) {
    var family = langInfo(lang).family;
    if (family === 'markup') return [
      ['comment', /<!--[\s\S]*?-->/y],
      ['meta', /<!DOCTYPE[^>]*>/iy],
      ['tag', /<\/?[A-Za-z][\w:-]*/y],
      ['attr', /[A-Za-z_:][\w:.-]*(?=\s*=)/y],
      ['string', /"[^"]*"|'[^']*'/y],
      ['punct', /[<>\/=]/y]
    ];
    if (family === 'css') return [
      ['comment', /\/\*[\s\S]*?\*\//y],
      ['string', /"[^"]*"|'[^']*'/y],
      ['at', /@[A-Za-z-]+/y],
      ['prop', /[-A-Za-z]+(?=\s*:)/y],
      ['sel', /[.#][\w-]+|::?[a-z-]+/y],
      ['num', /-?\d*\.?\d+(?:px|rem|em|%|vh|vw|fr|s|ms|deg|ch)?/y],
      ['punct', /[{}();:,>+~*]/y]
    ];
    if (family === 'json') return [
      ['key', /"[^"]*"(?=\s*:)/y],
      ['string', /"[^"]*"/y],
      ['lit', /\b(?:true|false|null)\b/y],
      ['num', /-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/y],
      ['punct', /[{}[\]:,]/y]
    ];
    if (family === 'php') return [
      ['comment', /\/\/[^\n]*|#[^\n]*|\/\*[\s\S]*?\*\//y],
      ['meta', /<\?php|<\?=|\?>/y],
      ['var', /\$[A-Za-z_]\w*/y],
      ['string', /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/y],
      ['kw', words(KW_PHP)],
      ['num', /\b\d+(?:\.\d+)?\b/y],
      ['fn', /[A-Za-z_]\w*(?=\s*\()/y],
      ['punct', /[{}()[\];,.=<>!+\-*\/%&|?:]+/y]
    ];
    if (family === 'python') return [
      ['comment', /#[^\n]*/y],
      ['string', /"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/y],
      ['deco', /@[A-Za-z_][\w.]*/y],
      ['kw', words(KW_PY)],
      ['num', /\b\d+(?:\.\d+)?\b/y],
      ['fn', /[A-Za-z_]\w*(?=\s*\()/y],
      ['punct', /[{}()[\];,.=<>!+\-*\/%&|:]+/y]
    ];
    if (family === 'c') return [
      ['comment', /\/\/[^\n]*|\/\*[\s\S]*?\*\//y],
      ['pre', /#[ \t]*[a-z]+/y],
      ['string', /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])'|@"[^"]*"/y],
      ['kw', words(KW_C)],
      ['num', /\b\d+(?:\.\d+)?[fFlLuU]?\b/y],
      ['fn', /[A-Za-z_]\w*(?=\s*\()/y],
      ['punct', /[{}()[\];,.=<>!+\-*\/%&|?:~^]+/y]
    ];
    if (family === 'sql') return [
      ['comment', /--[^\n]*|\/\*[\s\S]*?\*\//y],
      ['string', /'(?:''|[^'])*'/y],
      ['kw', new RegExp('\\b(?:' + KW_SQL + ')\\b', 'iy')],
      ['num', /\b\d+(?:\.\d+)?\b/y],
      ['fn', /[A-Za-z_]\w*(?=\s*\()/y],
      ['punct', /[();,*=<>+\-\/.]+/y]
    ];
    if (family === 'shell') return [
      ['comment', /#[^\n]*/y],
      ['string', /"(?:\\.|[^"\\])*"|'[^']*'/y],
      ['var', /\$\{?[A-Za-z_]\w*\}?/y],
      ['kw', /\b(?:if|then|else|fi|for|do|done|while|case|esac|function|return|export|local|echo|cd|ls|cat|grep|sudo|apt|npm|git|curl)\b/y],
      ['num', /\b\d+\b/y],
      ['punct', /[{}()[\];,.=<>!+\-*\/%&|:]+/y]
    ];
    if (family === 'data') return [
      ['comment', /#[^\n]*/y],
      ['key', /[A-Za-z_][\w.-]*(?=\s*:)/y],
      ['string', /"[^"]*"|'[^']*'/y],
      ['lit', /\b(?:true|false|null|yes|no)\b/y],
      ['num', /-?\b\d+(?:\.\d+)?\b/y],
      ['punct', /[{}[\]:,-]/y]
    ];
    if (family === 'js') return [
      ['comment', /\/\/[^\n]*|\/\*[\s\S]*?\*\//y],
      ['string', /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\[\s\S]|[^`\\])*`/y],
      ['kw', words(KW_JS)],
      ['lit', /\b(?:true|false|null|undefined|NaN|Infinity)\b/y],
      ['num', /\b\d+(?:\.\d+)?(?:e[+-]?\d+)?\b/y],
      ['fn', /[A-Za-z_$][\w$]*(?=\s*\()/y],
      ['punct', /[{}()[\];,.=<>!+\-*\/%&|?:]+/y]
    ];
    return [];
  }

  function highlight(code, lang) {
    var list = rules(lang);
    var text = String(code == null ? '' : code);
    if (!list.length) return esc(text);
    var out = '', i = 0, n = text.length;
    while (i < n) {
      var hit = false;
      for (var r = 0; r < list.length; r++) {
        var re = list[r][1];
        re.lastIndex = i;
        var m = re.exec(text);
        if (m && m.index === i && m[0].length) {
          out += '<span class="cc-t-' + list[r][0] + '">' + esc(m[0]) + '</span>';
          i += m[0].length;
          hit = true;
          break;
        }
      }
      if (!hit) { out += esc(text[i]); i++; }
    }
    return out;
  }

  // ------------------------------------------------------- محرك المحاكاة
  // مش مترجم كامل: محرك بيقرا الكود ويشغّل الجزء اللي بيتكتب في الأمثلة
  // والتمارين (متغيرات، طباعة، حساب، شروط، حلقات، دوال بسيطة) وبيطلع نفس
  // اللي هيتطبع في الكونسول، ومعاه رقم السطر لو فيه خطأ.

  var MAX_STEPS = 300000;

  function tokenize(src, lang) {
    var text = String(src == null ? '' : src);
    var i = 0, n = text.length, out = [], line = 1;
    var hashComment = lang === 'py' || lang === 'rb' || lang === 'lua' || lang === 'sh';
    while (i < n) {
      var ch = text[i];
      if (ch === '\n') { line++; i++; continue; }
      if (ch === ' ' || ch === '\t' || ch === '\r') { i++; continue; }
      if (ch === '/' && text[i + 1] === '/') { while (i < n && text[i] !== '\n') i++; continue; }
      if (ch === '/' && text[i + 1] === '*') { i += 2; while (i < n && !(text[i] === '*' && text[i + 1] === '/')) { if (text[i] === '\n') line++; i++; } i += 2; continue; }
      if (hashComment && ch === '#') { while (i < n && text[i] !== '\n') i++; continue; }
      if (ch === '"' || ch === "'") {
        var quote = ch, start = ++i, buf = '';
        while (i < n && text[i] !== quote) {
          if (text[i] === '\\') { buf += unescapeChar(text[i + 1]); i += 2; continue; }
          if (text[i] === '\n') line++;
          buf += text[i++];
        }
        i++;
        out.push({ t: 'str', v: buf, line: line, dq: quote === '"' });
        continue;
      }
      if (/[0-9]/.test(ch)) {
        var num = '';
        while (i < n && /[0-9._]/.test(text[i])) { if (text[i] !== '_') num += text[i]; i++; }
        out.push({ t: 'num', v: Number(num), line: line });
        continue;
      }
      if (/[A-Za-z_$\\]/.test(ch)) {
        var word = '';
        while (i < n && /[A-Za-z0-9_$\\]/.test(text[i])) word += text[i++];
        out.push({ t: 'id', v: word, line: line });
        continue;
      }
      var three = text.substr(i, 2);
      if (['==', '!=', '<=', '>=', '&&', '||', '++', '--', '+=', '-=', '*=', '/=', '=>', '<<'].indexOf(three) >= 0) {
        out.push({ t: 'op', v: three, line: line });
        i += 2;
        continue;
      }
      out.push({ t: 'op', v: ch, line: line });
      i++;
    }
    return out;
  }

  function unescapeChar(c) {
    if (c === 'n') return '\n';
    if (c === 't') return '\t';
    if (c === 'r') return '\r';
    if (c === '0') return '\0';
    if (c === undefined) return '';
    return c;
  }

  // محلل التعبيرات (Pratt) — بيستخدمه كل اللغات.
  function ExprParser(tokens, pos) {
    this.t = tokens;
    this.i = pos || 0;
  }
  ExprParser.prototype.peek = function () { return this.t[this.i]; };
  ExprParser.prototype.next = function () { return this.t[this.i++]; };
  ExprParser.prototype.expect = function (v) {
    var tok = this.next();
    if (!tok || tok.v !== v) throw new RunError('متوقع ' + v + ' في السطر ' + (tok ? tok.line : '؟'));
    return tok;
  };

  function RunError(message, line) {
    this.name = 'RunError';
    this.message = message;
    this.line = line || null;
  }
  RunError.prototype.toString = function () { return this.message; };

  // في PHP النقطة وصل نصوص، مش وصول لعضو. بنعرف اللغة وقت التشغيل.
  var DOT_CONCAT = false;

  var PREC = {
    '||': 1, 'or': 1,
    '&&': 2, 'and': 2,
    '==': 3, '!=': 3,
    '<': 4, '>': 4, '<=': 4, '>=': 4,
    '+': 5, '-': 5, '.': 5,
    '*': 6, '/': 6, '%': 6
  };

  ExprParser.prototype.parseExpr = function (minPrec) {
    var left = this.parseUnary();
    for (;;) {
      var tok = this.peek();
      if (!tok) break;
      var op = tok.v;
      if (tok.t === 'id' && (op === 'and' || op === 'or')) op = op;
      else if (tok.t !== 'op' && !(tok.t === 'id' && (op === 'and' || op === 'or'))) break;
      var prec = PREC[op];
      if (!prec || prec < (minPrec || 0)) break;
      this.next();
      var right = this.parseExpr(prec + 1);
      left = { k: 'bin', op: op, a: left, b: right, line: tok.line };
    }
    return left;
  };

  ExprParser.prototype.parseUnary = function () {
    var tok = this.peek();
    if (!tok) throw new RunError('التعبير ناقص');
    if (tok.t === 'op' && (tok.v === '-' || tok.v === '!' || tok.v === '+')) {
      this.next();
      return { k: 'un', op: tok.v, a: this.parseUnary(), line: tok.line };
    }
    if (tok.t === 'id' && tok.v === 'not') {
      this.next();
      return { k: 'un', op: '!', a: this.parseUnary(), line: tok.line };
    }
    return this.parsePostfix();
  };

  ExprParser.prototype.parsePostfix = function () {
    var node = this.parsePrimary();
    for (;;) {
      var tok = this.peek();
      if (!tok) break;
      if (tok.v === '(') {
        this.next();
        var args = [];
        if (this.peek() && this.peek().v !== ')') {
          for (;;) {
            args.push(this.parseExpr(0));
            if (this.peek() && this.peek().v === ',') { this.next(); continue; }
            break;
          }
        }
        this.expect(')');
        node = { k: 'call', fn: node, args: args, line: tok.line };
        continue;
      }
      if (tok.v === '[') {
        this.next();
        var idx = this.parseExpr(0);
        this.expect(']');
        node = { k: 'index', obj: node, idx: idx, line: tok.line };
        continue;
      }
      if (tok.v === '.' && !DOT_CONCAT && this.t[this.i + 1] && this.t[this.i + 1].t === 'id') {
        this.next();
        var name = this.next().v;
        node = { k: 'member', obj: node, name: name, line: tok.line };
        continue;
      }
      if (tok.v === '++' || tok.v === '--') { this.next(); node = { k: 'post', op: tok.v, a: node, line: tok.line }; continue; }
      break;
    }
    return node;
  };

  ExprParser.prototype.parsePrimary = function () {
    var tok = this.next();
    if (!tok) throw new RunError('التعبير ناقص');
    if (tok.t === 'num') return { k: 'num', v: tok.v, line: tok.line };
    if (tok.t === 'str') return { k: 'str', v: tok.v, dq: tok.dq, line: tok.line };
    if (tok.v === '(') {
      var inner = this.parseExpr(0);
      this.expect(')');
      return inner;
    }
    if (tok.v === '[') {
      var items = [];
      if (this.peek() && this.peek().v !== ']') {
        for (;;) {
          items.push(this.parseExpr(0));
          if (this.peek() && this.peek().v === ',') { this.next(); continue; }
          break;
        }
      }
      this.expect(']');
      return { k: 'arr', items: items, line: tok.line };
    }
    if (tok.t === 'id') {
      if (tok.v === 'true' || tok.v === 'True') return { k: 'bool', v: true, line: tok.line };
      if (tok.v === 'false' || tok.v === 'False') return { k: 'bool', v: false, line: tok.line };
      if (tok.v === 'null' || tok.v === 'None' || tok.v === 'nil' || tok.v === 'NULL') return { k: 'null', line: tok.line };
      return { k: 'id', name: tok.v, line: tok.line };
    }
    throw new RunError('مش فاهم الرمز «' + tok.v + '» في السطر ' + tok.line, tok.line);
  };

  // القيم: رقم، نص، منطقي، مصفوفة، null. مفيش كائنات معقدة، وده كفاية للأمثلة.
  function toStr(v) {
    if (v === null || v === undefined) return '';
    if (Array.isArray(v)) return v.map(toStr).join(', ');
    if (typeof v === 'boolean') return v ? 'true' : 'false';
    return String(v);
  }
  function toNum(v) {
    if (typeof v === 'number') return v;
    if (typeof v === 'boolean') return v ? 1 : 0;
    var n = parseFloat(String(v).trim());
    return isNaN(n) ? 0 : n;
  }
  function truthy(v) {
    if (Array.isArray(v)) return v.length > 0;
    if (v === null || v === undefined || v === '' || v === 0 || v === false) return false;
    return true;
  }
  function plus(a, b) {
    if (typeof a === 'string' || typeof b === 'string') {
      if (Array.isArray(a) || Array.isArray(b)) return toStr(a) + toStr(b);
      return toStr(a) + toStr(b);
    }
    return toNum(a) + toNum(b);
  }

  var BUILTINS = {
    len: function (v) { return Array.isArray(v) || typeof v === 'string' ? v.length : 0; },
    strlen: function (v) { return toStr(v).length; },
    count: function (v) { return Array.isArray(v) ? v.length : toStr(v).length; },
    str: toStr,
    int: function (v) { return Math.trunc(toNum(v)); },
    float: toNum,
    abs: function (v) { return Math.abs(toNum(v)); },
    round: function (v, d) { var p = Math.pow(10, d || 0); return Math.round(toNum(v) * p) / p; },
    floor: function (v) { return Math.floor(toNum(v)); },
    ceil: function (v) { return Math.ceil(toNum(v)); },
    sqrt: function (v) { return Math.sqrt(toNum(v)); },
    pow: function (a, b) { return Math.pow(toNum(a), toNum(b)); },
    min: function () { return Math.min.apply(null, [].slice.call(arguments).map(toNum)); },
    max: function () { return Math.max.apply(null, [].slice.call(arguments).map(toNum)); },
    sum: function (v) { return (Array.isArray(v) ? v : [v]).reduce(function (a, b) { return toNum(a) + toNum(b); }, 0); },
    range: function (a, b, step) {
      var start = b === undefined ? 0 : toNum(a), end = b === undefined ? toNum(a) : toNum(b), s = toNum(step || 1) || 1, out = [];
      if (s > 0) for (var i = start; i < end; i += s) out.push(i);
      else for (var j = start; j > end; j += s) out.push(j);
      return out;
    },
    upper: function (v) { return toStr(v).toUpperCase(); },
    lower: function (v) { return toStr(v).toLowerCase(); },
    strtoupper: function (v) { return toStr(v).toUpperCase(); },
    strtolower: function (v) { return toStr(v).toLowerCase(); },
    ucfirst: function (v) { var s = toStr(v); return s.charAt(0).toUpperCase() + s.slice(1); },
    trim: function (v) { return toStr(v).trim(); },
    split: function (v, sep) { return toStr(v).split(sep === undefined ? ' ' : toStr(sep)); },
    join: function (arr, sep) { return (Array.isArray(arr) ? arr : [arr]).map(toStr).join(sep === undefined ? '' : toStr(sep)); },
    repeat: function (v, n) { return toStr(v).repeat(Math.max(0, toNum(n))); },
    reverse: function (v) { return Array.isArray(v) ? v.slice().reverse() : toStr(v).split('').reverse().join(''); },
    push: function (arr, v) { if (Array.isArray(arr)) arr.push(v); return arr; },
    append: function (arr, v) { if (Array.isArray(arr)) arr.push(v); return arr; },
    sort: function (v) { return Array.isArray(v) ? v.slice().sort() : v; },
    rand: function (a, b) { var lo = a === undefined ? 0 : toNum(a), hi = b === undefined ? 100 : toNum(b); return Math.floor(Math.random() * (hi - lo + 1)) + lo; },
    randint: function (a, b) { return BUILTINS.rand(a, b); },
    isset: function (v) { return v !== null && v !== undefined; },
    empty: function (v) { return !truthy(v); },
    array: function () { return [].slice.call(arguments); },
    intval: function (v) { return Math.trunc(toNum(v)); },
    sizeof: function (v) { return BUILTINS.len(v); },
    str_replace: function (a, b, c) { return toStr(c).split(toStr(a)).join(toStr(b)); },
    LEN: function (v) { return BUILTINS.len(v); },
    UPPER: function (v) { return toStr(v).toUpperCase(); },
    LOWER: function (v) { return toStr(v).toLowerCase(); },
    CONCAT: function () { return [].slice.call(arguments).map(toStr).join(''); },
    ROUND: function (v, d) { return BUILTINS.round(v, d); },
    NOW: function () { return '2026-12-08'; },
    sprintf: function (fmt) { return formatPrint(toStr(fmt), [].slice.call(arguments, 1)); }
  };

  function formatPrint(fmt, args) {
    var i = 0;
    return String(fmt).replace(/%[sdifc%]/g, function (m) {
      if (m === '%%') return '%';
      var v = args[i++];
      if (m === '%d' || m === '%i') return String(Math.trunc(toNum(v)));
      if (m === '%f') return toNum(v).toFixed(6);
      if (m === '%c') return String.fromCharCode(toNum(v));
      return toStr(v);
    }).replace(/\\n/g, '\n').replace(/\\t/g, '\t');
  }

  function Machine(lang) {
    this.lang = lang;
    this.out = [];
    this.scope = Object.create(null);
    this.steps = 0;
    this.depth = 0;
    this.signal = null;
  }
  Machine.prototype.log = function (type, text) { this.out.push({ type: type, text: String(text) }); };
  Machine.prototype.tick = function (line) {
    if (++this.steps > MAX_STEPS) throw new RunError('الكود لَفّ أكتر من اللازم (حلقة مش بتقف؟) في السطر ' + (line || '؟'), line);
  };
  Machine.prototype.get = function (name) {
    var key = String(name).replace(/^\$/, '');
    if (key in this.scope) return this.scope[key];
    if (BUILTINS[key]) return { __builtin: key };
    if (key === 'console') return { __console: true };
    if (key === 'Console' || key === 'System') return { __sys: key };
    if (key === 'Math') return { __math: true };
    if (key === 'std') return { __std: true };
    if (key === 'endl' || key === 'ENDL') return '\n';
    throw new RunError('المتغير «' + key + '» مش معرّف', this.line);
  };
  Machine.prototype.set = function (name, value) {
    this.scope[String(name).replace(/^\$/, '')] = value;
    return value;
  };

  Machine.prototype.eval = function (node) {
    if (!node) return null;
    var self = this;
    switch (node.k) {
      case 'num': return node.v;
      case 'str':
        if (this.lang === 'php' && node.dq) {
          var self2 = this;
          return String(node.v).replace(/\{\$([A-Za-z_]\w*)\}|\$([A-Za-z_]\w*)/g, function (_, a, b) {
            var name = a || b;
            return name in self2.scope ? toStr(self2.scope[name]) : '';
          });
        }
        return node.v;
      case 'bool': return node.v;
      case 'null': return null;
      case 'arr': return node.items.map(function (it) { return self.eval(it); });
      case 'id': return this.get(node.name);
      case 'un': {
        var v = this.eval(node.a);
        if (node.op === '-') return -toNum(v);
        if (node.op === '!') return !truthy(v);
        return toNum(v);
      }
      case 'post': {
        var old = toNum(this.eval(node.a));
        if (node.a.k === 'id') this.set(node.a.name, old + (node.op === '++' ? 1 : -1));
        return old;
      }
      case 'bin': {
        var a = this.eval(node.a);
        if (node.op === '&&' || node.op === 'and') return truthy(a) ? this.eval(node.b) : a;
        if (node.op === '||' || node.op === 'or') return truthy(a) ? a : this.eval(node.b);
        var b = this.eval(node.b);
        switch (node.op) {
          case '+': return plus(a, b);
          case '.': return toStr(a) + toStr(b);
          case '-': return toNum(a) - toNum(b);
          case '*': return toNum(a) * toNum(b);
          case '/': return toNum(b) === 0 ? 0 : toNum(a) / toNum(b);
          case '%': return toNum(a) % toNum(b);
          case '==': return toStr(a) === toStr(b) || toNum(a) === toNum(b);
          case '!=': return !(toStr(a) === toStr(b) || toNum(a) === toNum(b));
          case '<': return toNum(a) < toNum(b);
          case '>': return toNum(a) > toNum(b);
          case '<=': return toNum(a) <= toNum(b);
          case '>=': return toNum(a) >= toNum(b);
          default: throw new RunError('عملية مش مدعومة: ' + node.op, node.line);
        }
      }
      case 'index': {
        var obj = this.eval(node.obj);
        var idx = this.eval(node.idx);
        if (Array.isArray(obj) || typeof obj === 'string') {
          var at = typeof idx === 'string' ? obj.indexOf(idx) : toNum(idx);
          return obj[at];
        }
        return null;
      }
      case 'member': {
        var base = this.eval(node.obj);
        if (base && base.__sys === 'Console') return { __console: true };
        if (base && base.__sys === 'System' && node.name === 'out') return { __console: true };
        if (base && base.__math) return { __builtin: node.name };
        if (base && base.__std && node.name === 'cout') return { __cout: true };
        return null;
      }
      case 'call': return this.callNode(node);
      default: throw new RunError('تعبير غير معروف', node.line);
    }
  };

  Machine.prototype.callNode = function (node) {
    var self = this;
    var args = node.args.map(function (a) { return self.eval(a); });
    var fn = node.fn.k === 'id' ? node.fn.name.replace(/^\$/, '') : null;
    if (node.fn.k === 'member') {
      var objName = node.fn.obj.k === 'id' ? node.fn.obj.name : '';
      var full = objName + '.' + node.fn.name;
      if (full === 'Console.WriteLine' || full === 'console.log' || full === 'System.out.println' ||
          full === 'Console.Write' || full === 'System.out.print' || full === 'console.info') {
        this.log('out', args.map(toStr).join(' '));
        return null;
      }
      fn = node.fn.name;
    }
    if (fn === 'print' || fn === 'println' || fn === 'echo') {
      this.log('out', args.map(toStr).join(' '));
      return null;
    }
    if (fn === 'printf') { this.log('out', formatPrint(toStr(args[0]), args.slice(1))); return null; }
    if (fn === 'puts' || fn === 'println' && this.lang === 'cs') { this.log('out', toStr(args[0])); return null; }
    if (fn === 'var_dump' || fn === 'print_r') { this.log('out', toStr(args[0])); return null; }
    if (fn === 'input') { this.log('note', 'input() مش متاح في المحاكاة، بيرجع نص فاضي'); return ''; }
    if (BUILTINS[fn]) return BUILTINS[fn].apply(null, args);
    throw new RunError('الدالة «' + (fn || '؟') + '» مش موجودة في المحاكاة', node.line);
  };

  // ------------------------------------------- قراءة العبارات (لغات الأقواس)
  function BraceParser(tokens) {
    this.t = tokens;
    this.i = 0;
  }

  BraceParser.prototype.peek = function (k) { return this.t[this.i + (k || 0)]; };
  BraceParser.prototype.atEnd = function () { return this.i >= this.t.length; };

  BraceParser.prototype.parseAll = function () { return this.parseUntil(false); };

  BraceParser.prototype.parseUntil = function (inBrace) {
    var body = [];
    while (!this.atEnd()) {
      var tok = this.peek();
      if (tok.v === '}') { this.i++; if (inBrace) return body; continue; }
      if (tok.v === ';') { this.i++; continue; }
      if (tok.v === '{') { this.i++; body.push({ k: 'block', body: this.parseUntil(true) }); continue; }
      if (tok.t === 'id') {
        var w = tok.v;
        if (w === 'if') { body.push(this.parseIf()); continue; }
        if (w === 'while') { body.push(this.parseWhile()); continue; }
        if (w === 'for') { body.push(this.parseFor()); continue; }
        if (w === 'do') { this.i++; var first = this.parseStatement(); this.skipWord('while'); this.skipParens(); this.eatSemi(); body.push({ k: 'while', cond: { k: 'bool', v: true }, body: first }); continue; }
        if (w === 'switch') { this.skipBlockAfterParens(); continue; }
        if (w === 'class' || w === 'struct' || w === 'interface' || w === 'enum' || w === 'namespace') { this.skipNamedBlock(); continue; }
        if (w === 'return') { this.i++; var rv = this.collectToSemi(); body.push({ k: 'return', expr: rv.length ? this.parseExprList(rv) : null, line: tok.line }); continue; }
        if (w === 'break') { this.i++; this.eatSemi(); body.push({ k: 'break', line: tok.line }); continue; }
        if (w === 'continue') { this.i++; this.eatSemi(); body.push({ k: 'continue', line: tok.line }); continue; }
        if (w === 'use' || w === 'using' || w === 'import' || w === 'package' || w === 'include' || w === 'require' || w === 'include_once' || w === 'require_once' || w === 'require_once') { this.skipToSemi(); continue; }
        if (w === 'public' || w === 'private' || w === 'protected' || w === 'static' || w === 'final' || w === 'const' || w === 'readonly' || w === 'export' || w === 'abstract' || w === 'override' || w === 'virtual' || w === 'async') {
          this.i++;
          continue;
        }
        // دالة أو ميثود: [نوع] name(...) {  — بنشغّل main وبنطنّش الباقي
        var fnAt = -1;
        for (var step = 0; step <= 2; step++) {
          var probe = this.t[this.i + step];
          if (probe && probe.v === '(') { fnAt = this.i + step; break; }
        }
        if (fnAt > -1) {
          var close = this.matchParen(fnAt);
          if (close > -1 && this.t[close + 1] && this.t[close + 1].v === '{') {
            var fnName = fnAt > 0 ? this.t[fnAt - 1].v : '';
            this.i = close + 2;
            var fnBody = this.parseUntil(true);
            if (fnName === 'main' || fnName === 'Main') body.push({ k: 'block', body: fnBody });
            continue;
          }
        }
      }
      body.push(this.parseSimple());
    }
    return body;
  };

  BraceParser.prototype.matchParen = function (from) {
    var depth = 0;
    for (var k = from; k < this.t.length; k++) {
      if (this.t[k].v === '(') depth++;
      else if (this.t[k].v === ')') { depth--; if (depth === 0) return k; }
    }
    return -1;
  };

  BraceParser.prototype.skipWord = function (word) { if (this.peek() && this.peek().v === word) this.i++; };
  BraceParser.prototype.eatSemi = function () { if (this.peek() && this.peek().v === ';') this.i++; };
  BraceParser.prototype.skipToSemi = function () { while (!this.atEnd() && this.peek().v !== ';') this.i++; this.eatSemi(); };
  BraceParser.prototype.skipParens = function () {
    if (!this.peek() || this.peek().v !== '(') return;
    var close = this.matchParen(this.i);
    this.i = close > -1 ? close + 1 : this.t.length;
  };
  BraceParser.prototype.skipBlockAfterParens = function () { this.i++; this.skipParens(); if (this.peek() && this.peek().v === '{') { this.i++; this.parseUntil(true); } else this.skipToSemi(); };
  BraceParser.prototype.skipNamedBlock = function () {
    while (!this.atEnd() && this.peek().v !== '{' && this.peek().v !== ';') this.i++;
    if (this.peek() && this.peek().v === '{') { this.i++; this.parseUntil(true); } else this.eatSemi();
  };

  BraceParser.prototype.collectToSemi = function () {
    var out = [], depth = 0;
    while (!this.atEnd()) {
      var tok = this.peek();
      if (tok.v === '(' || tok.v === '[' || tok.v === '{') depth++;
      if (tok.v === ')' || tok.v === ']' || tok.v === '}') {
        if (depth === 0) break;
        depth--;
      }
      if (tok.v === ';' && depth === 0) break;
      out.push(tok);
      this.i++;
    }
    this.eatSemi();
    return out;
  };

  BraceParser.prototype.parseExprList = function (tokens) {
    var p = new ExprParser(tokens, 0);
    return p.parseExpr(0);
  };

  BraceParser.prototype.parseStatement = function () {
    if (this.peek() && this.peek().v === '{') { this.i++; return { k: 'block', body: this.parseUntil(true) }; }
    if (this.peek() && this.peek().t === 'id') {
      if (this.peek().v === 'if') return this.parseIf();
      if (this.peek().v === 'while') return this.parseWhile();
      if (this.peek().v === 'for') return this.parseFor();
    }
    return this.parseSimple();
  };

  BraceParser.prototype.parseParenExpr = function () {
    this.skipParens();
    var start = this.i;
    return start;
  };

  BraceParser.prototype.takeParenTokens = function () {
    if (!this.peek() || this.peek().v !== '(') return [];
    var close = this.matchParen(this.i);
    if (close < 0) { this.i = this.t.length; return []; }
    var inner = this.t.slice(this.i + 1, close);
    this.i = close + 1;
    return inner;
  };

  BraceParser.prototype.parseIf = function () {
    var line = this.peek().line;
    this.i++;
    var condTokens = this.takeParenTokens();
    var then = this.parseStatement();
    var alt = null;
    if (this.peek() && this.peek().v === 'else') {
      this.i++;
      if (this.peek() && this.peek().v === 'if') alt = this.parseIf();
      else alt = this.parseStatement();
    }
    return { k: 'if', cond: this.parseExprList(condTokens), then: then, else: alt, line: line };
  };

  BraceParser.prototype.parseWhile = function () {
    var line = this.peek().line;
    this.i++;
    var condTokens = this.takeParenTokens();
    var body = this.parseStatement();
    return { k: 'while', cond: this.parseExprList(condTokens), body: body, line: line };
  };

  BraceParser.prototype.parseFor = function () {
    var line = this.peek().line;
    this.i++;
    var inner = this.takeParenTokens();
    // for (int x : arr)  /  foreach style
    var colon = -1, depth = 0;
    for (var k = 0; k < inner.length; k++) {
      if (inner[k].v === '(' || inner[k].v === '[') depth++;
      if (inner[k].v === ')' || inner[k].v === ']') depth--;
      if (depth === 0 && inner[k].v === ':') { colon = k; break; }
    }
    var body = this.parseStatement();
    if (colon > -1) {
      var leftTokens = inner.slice(0, colon);
      var rightTokens = inner.slice(colon + 1);
      var varName = null;
      for (var q = leftTokens.length - 1; q >= 0; q--) {
        if (leftTokens[q].t === 'id') { varName = leftTokens[q].v; break; }
      }
      return { k: 'foreach', name: varName, list: this.parseExprList(rightTokens), body: body, line: line };
    }
    var parts = [], cur = [];
    depth = 0;
    for (var m = 0; m < inner.length; m++) {
      if (inner[m].v === '(') depth++;
      if (inner[m].v === ')') depth--;
      if (depth === 0 && inner[m].v === ';') { parts.push(cur); cur = []; continue; }
      cur.push(inner[m]);
    }
    parts.push(cur);
    return {
      k: 'for',
      init: parts[0] && parts[0].length ? this.classifySimple(parts[0]) : null,
      cond: parts[1] && parts[1].length ? this.parseExprList(parts[1]) : null,
      step: parts[2] && parts[2].length ? this.classifySimple(parts[2]) : null,
      body: body,
      line: line
    };
  };

  // عبارة بسيطة: إسناد، أو نداء دالة، أو إعلان متغير بنوع.
  BraceParser.prototype.classifySimple = function (tokens) {
    var line = tokens[0] ? tokens[0].line : null;
    if (!tokens.length) return { k: 'skip', line: line };

    // cout << ... << endl;
    if (tokens[0].v === 'cout') {
      var chunks = [], cur = [];
      for (var c = 1; c < tokens.length; c++) {
        if (tokens[c].v === '<<') { chunks.push(cur); cur = []; continue; }
        cur.push(tokens[c]);
      }
      chunks.push(cur);
      return { k: 'cout', chunks: chunks.filter(function (ch) { return ch.length; }).map(function (ch) { return this.parseExprList(ch); }, this), line: line };
    }

    // echo a, b;   /  print a;
    if (tokens[0].v === 'echo' || (tokens[0].v === 'print' && tokens[1] && tokens[1].v !== '(')) {
      var pieces = [], part = [];
      var pd = 0;
      for (var e = 1; e < tokens.length; e++) {
        if (tokens[e].v === '(') pd++;
        if (tokens[e].v === ')') pd--;
        if (pd === 0 && tokens[e].v === ',') { pieces.push(part); part = []; continue; }
        part.push(tokens[e]);
      }
      pieces.push(part);
      return { k: 'print', args: pieces.filter(function (p) { return p.length; }).map(function (p) { return this.parseExprList(p); }, this), line: line };
    }

    // إسناد: نوع؟ اسم (=|+=|-=|*=) قيمة
    var depth = 0, eqAt = -1, opKind = '=';
    for (var i = 0; i < tokens.length; i++) {
      var v = tokens[i].v;
      if (v === '(' || v === '[' || v === '{') depth++;
      if (v === ')' || v === ']' || v === '}') depth--;
      if (depth === 0 && (v === '=' || v === '+=' || v === '-=' || v === '*=' || v === '/=')) { eqAt = i; opKind = v; break; }
    }
    if (eqAt > 0) {
      var left = tokens.slice(0, eqAt);
      var right = tokens.slice(eqAt + 1);
      var name = null;
      for (var q = left.length - 1; q >= 0; q--) {
        if (left[q].t === 'id') { name = left[q].v; break; }
      }
      if (name && right.length) {
        return { k: 'assign', name: name, op: opKind, expr: this.parseExprList(right), line: line };
      }
    }
    return { k: 'expr', expr: this.parseExprList(tokens), line: line };
  };

  BraceParser.prototype.parseSimple = function () {
    var tokens = this.collectToSemi();
    return this.classifySimple(tokens);
  };

  Machine.prototype.execBody = function (body) {
    for (var i = 0; i < (body || []).length; i++) {
      var sig = this.execNode(body[i]);
      if (sig) return sig;
    }
    return null;
  };

  Machine.prototype.execNode = function (s) {
    if (!s) return null;
    if (s.line) this.line = s.line;
    this.tick(s.line);
    switch (s.k) {
      case 'block': return this.execBody(s.body);
      case 'skip': return null;
      case 'if':
        if (truthy(this.eval(s.cond))) return this.execNode(s.then);
        if (s.else) return this.execNode(s.else);
        return null;
      case 'while': {
        var guard = 0;
        while (truthy(this.eval(s.cond))) {
          this.tick(s.line);
          if (++guard > 100000) throw new RunError('حلقة while مش بتقف', s.line);
          var sig = this.execNode(s.body);
          if (sig === 'break') break;
          if (sig && sig !== 'continue') return sig;
        }
        return null;
      }
      case 'for': {
        if (s.init) this.execNode(s.init);
        var g2 = 0;
        while (!s.cond || truthy(this.eval(s.cond))) {
          this.tick(s.line);
          if (++g2 > 100000) throw new RunError('حلقة for مش بتقف', s.line);
          var sig2 = this.execNode(s.body);
          if (sig2 === 'break') break;
          if (sig2 && sig2 !== 'continue') return sig2;
          if (s.step) this.execNode(s.step);
        }
        return null;
      }
      case 'foreach': {
        var list = this.eval(s.list);
        if (!Array.isArray(list)) list = [];
        for (var q = 0; q < list.length; q++) {
          this.tick(s.line);
          if (s.name) this.set(s.name, list[q]);
          var sig3 = this.execNode(s.body);
          if (sig3 === 'break') break;
          if (sig3 && sig3 !== 'continue') return sig3;
        }
        return null;
      }
      case 'assign': {
        var val = this.eval(s.expr);
        if (s.op && s.op !== '=') {
          var old = this.get(s.name);
          if (s.op === '+=') val = plus(old, val);
          else if (s.op === '-=') val = toNum(old) - toNum(val);
          else if (s.op === '*=') val = toNum(old) * toNum(val);
          else if (s.op === '/=') val = toNum(val) === 0 ? 0 : toNum(old) / toNum(val);
        }
        this.set(s.name, val);
        return null;
      }
      case 'print': {
        var pieces = [];
        for (var pi = 0; pi < s.args.length; pi++) pieces.push(toStr(this.eval(s.args[pi])));
        this.log('out', pieces.join(s.sep || ''));
        return null;
      }
      case 'cout': {
        var line = '';
        for (var ci = 0; ci < s.chunks.length; ci++) line += toStr(this.eval(s.chunks[ci]));
        this.log('out', line);
        return null;
      }
      case 'expr': this.eval(s.expr); return null;
      case 'break': return 'break';
      case 'continue': return 'continue';
      case 'return': return { ret: s.expr ? this.eval(s.expr) : null };
      default: return null;
    }
  };

  // ------------------------------------------------------ بايثون (بالمسافات)
  function execPython(m, code) {
    var raw = String(code).replace(/\r/g, '').split('\n');
    var items = [];
    raw.forEach(function (line, idx) {
      var spaced = line.replace(/\t/g, '    ');
      var text = spaced.trim();
      if (!text || text.charAt(0) === '#') return;
      items.push({ indent: spaced.match(/^ */)[0].length, text: text, line: idx + 1 });
    });
    var pos = 0;

    function childIndent(parent) {
      return pos < items.length && items[pos].indent > parent ? items[pos].indent : parent + 4;
    }
    function parseBlock(indent) {
      var body = [];
      while (pos < items.length && items[pos].indent >= indent) {
        if (items[pos].indent > indent) { pos++; continue; }
        body.push(parseStatement(items[pos]));
      }
      return body;
    }
    function exprOf(text) {
      var tokens = tokenize(text, 'py');
      var p = new ExprParser(tokens, 0);
      return p.parseExpr(0);
    }
    function parseStatement(it) {
      var t = it.text;
      var line = it.line;
      if (/^if\b[\s\S]*:$/.test(t)) {
        pos++;
        var cond = t.replace(/^if\s+/, '').replace(/:$/, '');
        var thenBody = parseBlock(childIndent(it.indent));
        var alt = null;
        if (pos < items.length && /^elif\b[\s\S]*:$/.test(items[pos].text)) alt = parseStatement(items[pos]);
        else if (pos < items.length && /^else\s*:$/.test(items[pos].text)) { pos++; alt = { k: 'block', body: parseBlock(childIndent(it.indent)) }; }
        return { k: 'if', cond: exprOf(cond), then: { k: 'block', body: thenBody }, else: alt, line: line };
      }
      if (/^for\b[\s\S]*:$/.test(t)) {
        pos++;
        var head = t.replace(/^for\s+/, '').replace(/:$/, '');
        var mIn = head.match(/^([A-Za-z_]\w*)\s+in\s+([\s\S]+)$/);
        var body = { k: 'block', body: parseBlock(childIndent(it.indent)) };
        if (!mIn) return { k: 'skip', line: line };
        return { k: 'foreach', name: mIn[1], list: exprOf(mIn[2]), body: body, line: line };
      }
      if (/^while\b[\s\S]*:$/.test(t)) {
        pos++;
        var wcond = t.replace(/^while\s+/, '').replace(/:$/, '');
        return { k: 'while', cond: exprOf(wcond), body: { k: 'block', body: parseBlock(childIndent(it.indent)) }, line: line };
      }
      if (/^(def|class)\b[\s\S]*:$/.test(t)) {
        pos++;
        parseBlock(childIndent(it.indent));
        return { k: 'skip', line: line };
      }
      if (/^(try|except|finally|with|elif|else)\b[\s\S]*:$/.test(t)) {
        pos++;
        parseBlock(childIndent(it.indent));
        return { k: 'skip', line: line };
      }
      pos++;
      if (/^print\b/.test(t)) {
        var inner = t.replace(/^print\s*/, '');
        if (inner.charAt(0) === '(' && inner.slice(-1) === ')') inner = inner.slice(1, -1);
        var args = [];
        if (inner.trim()) {
          var depth = 0, cur = '';
          for (var i = 0; i < inner.length; i++) {
            var ch = inner[i];
            if (ch === '(' || ch === '[') depth++;
            if (ch === ')' || ch === ']') depth--;
            if (ch === ',' && depth === 0) { args.push(cur); cur = ''; continue; }
            cur += ch;
          }
          args.push(cur);
        }
        return { k: 'print', sep: ' ', args: args.filter(function (a) { return a.trim(); }).map(function (a) { return exprOf(a); }), line: line };
      }
      if (/^return\b/.test(t)) {
        var rv = t.replace(/^return\s*/, '');
        return { k: 'return', expr: rv ? exprOf(rv) : null, line: line };
      }
      if (/^break\b/.test(t)) return { k: 'break', line: line };
      if (/^continue\b/.test(t)) return { k: 'continue', line: line };
      if (/^(pass|import|from|global|nonlocal|del|assert)\b/.test(t)) return { k: 'skip', line: line };
      var mAssign = t.match(/^([A-Za-z_]\w*)\s*(\+=|-=|\*=|\/=|=)\s*([\s\S]+)$/);
      if (mAssign) return { k: 'assign', name: mAssign[1], op: mAssign[2], expr: exprOf(mAssign[3]), line: line };
      return { k: 'expr', expr: exprOf(t), line: line };
    }

    var tree = parseBlock(0);
    return m.execBody(tree);
  }

  // --------------------------------------------------------------- SQL وShell
  function splitTop(text, sep) {
    var out = [], cur = '', depth = 0, quote = null;
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (quote) { cur += ch; if (ch === quote) quote = null; continue; }
      if (ch === "'" || ch === '"') { quote = ch; cur += ch; continue; }
      if (ch === '(') depth++;
      if (ch === ')') depth--;
      if (ch === sep && depth === 0) { out.push(cur); cur = ''; continue; }
      cur += ch;
    }
    out.push(cur);
    return out.map(function (s) { return s.trim(); }).filter(Boolean);
  }

  function execSql(m, code) {
    var parts = String(code).split(';').map(function (s) { return s.trim(); }).filter(Boolean);
    parts.forEach(function (st) {
      var low = st.toLowerCase();
      var head = st.split('\n')[0];
      if (/^select\b/.test(low)) {
        var body = st.replace(/^select\s+/i, '').replace(/\s+from\s+[\s\S]*$/i, '');
        if (body.trim() === '*') { m.log('note', 'المحاكاة مابتقراش جداول، جرّب SELECT بتعبير زي 1 + 1'); return; }
        var cells = splitTop(body, ',').map(function (p) {
          var clean = p.replace(/\s+as\s+[\w]+$/i, '').trim();
          try { return toStr(m.eval(new ExprParser(tokenize(clean, 'sql'), 0).parseExpr(0))); }
          catch (e) { return '?'; }
        });
        m.log('out', cells.join(' | '));
        return;
      }
      if (/^(create|insert|update|delete|drop|alter|truncate)\b/.test(low)) {
        m.log('note', head.slice(0, 70) + ' — اتنفذت في المحاكاة (مفيش تخزين حقيقي)');
        return;
      }
      m.log('note', head.slice(0, 70));
    });
  }

  function execShell(m, code) {
    String(code).split('\n').forEach(function (line) {
      var t = line.trim();
      if (!t || t.charAt(0) === '#') return;
      if (/^echo\b/.test(t)) {
        var text = t.replace(/^echo\s+/, '').replace(/^["']|["']$/g, '');
        m.log('out', text.replace(/\$\{?([A-Za-z_]\w*)\}?/g, function (_, name) {
          return m.scope[name] === undefined ? '' : toStr(m.scope[name]);
        }));
        return;
      }
      if (/^(export|set)\b/.test(t)) {
        var mm = t.match(/([A-Za-z_]\w*)=(.*)/);
        if (mm) m.set(mm[1], mm[2].replace(/^["']|["']$/g, ''));
        return;
      }
      m.log('note', '$ ' + t);
    });
  }

  // ------------------------------------------------------------------ التشغيل
  function run(code, lang) {
    var info = langInfo(lang);
    var m = new Machine(lang);
    DOT_CONCAT = info.engine === 'php';
    var src = String(code == null ? '' : code);
    try {
      if (info.engine === 'php') {
        src = src.replace(/<\?php/gi, '').replace(/\?>/g, '');
        var bp = new BraceParser(tokenize(src, 'php'));
        m.execBody(bp.parseAll());
      } else if (info.engine === 'c') {
        src = src.replace(/^\s*#\s*(include|define|pragma)[^\n]*/gm, '');
        var cp = new BraceParser(tokenize(src, 'c'));
        m.execBody(cp.parseAll());
      } else if (info.engine === 'python') {
        execPython(m, src);
      } else if (info.engine === 'sql') {
        execSql(m, src);
      } else if (info.engine === 'shell') {
        execShell(m, src);
      } else {
        return { ok: false, engine: info.engine, out: [{ type: 'note', text: 'اللغة دي بتتعرض في تبويب المعاينة، مش في الكونسول.' }] };
      }
      if (!m.out.length) m.log('note', 'الكود اتنفذ من غير أي طباعة.');
      return { ok: true, engine: info.engine, out: m.out };
    } catch (error) {
      m.log('err', (error && error.message) || String(error));
      return { ok: false, engine: info.engine, out: m.out, error: (error && error.message) || String(error) };
    }
  }

  // ------------------------------------------------------------------ الواجهة
  var CSS = [
    '.cc{--cc-ink:#0f172a;--cc-dim:#64748b;--cc-line:#e3e8ef;--cc-bg:#fff;--cc-soft:#f6f8fa;--cc-accent:#167a71;',
    '  direction:rtl;font-family:"Segoe UI",system-ui,-apple-system,"Noto Kufi Arabic",sans-serif;color:var(--cc-ink);',
    '  background:var(--cc-bg);border:1px solid var(--cc-line);border-radius:18px;overflow:hidden;display:flex;flex-direction:column;',
    '  box-shadow:0 1px 2px rgba(15,23,42,.05),0 18px 40px -28px rgba(15,23,42,.35)}',
    '.cc *{box-sizing:border-box}',
    '.cc-head{display:flex;align-items:center;gap:10px;padding:12px 14px;border-bottom:1px solid var(--cc-line);background:var(--cc-bg)}',
    '.cc-name{font-weight:700;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.cc-badge{font-size:11px;font-weight:700;color:var(--cc-accent);background:color-mix(in srgb,var(--cc-accent) 10%,#fff);',
    '  border:1px solid color-mix(in srgb,var(--cc-accent) 26%,#fff);padding:3px 8px;border-radius:999px;white-space:nowrap}',
    '.cc-actions{margin-inline-start:auto;display:flex;gap:6px}',
    '.cc-btn{font:inherit;font-size:12.5px;font-weight:600;color:var(--cc-ink);background:var(--cc-soft);border:1px solid var(--cc-line);',
    '  border-radius:9px;padding:6px 11px;cursor:pointer;white-space:nowrap;transition:.15s}',
    '.cc-btn:hover{background:#eef2f6}',
    '.cc-btn[data-on="1"]{background:var(--cc-accent);border-color:var(--cc-accent);color:#fff}',
    '.cc-panes{position:relative;flex:1;min-height:0;display:flex}',
    '.cc-pane{display:none;flex:1;min-width:0;flex-direction:column}',
    '.cc-pane.on{display:flex}',
    '.cc-tools{display:flex;align-items:center;gap:6px;padding:8px 10px;border-bottom:1px solid var(--cc-line);background:var(--cc-soft);flex-wrap:wrap}',
    '.cc-pos{margin-inline-start:auto;font-size:11.5px;color:var(--cc-dim);font-variant-numeric:tabular-nums}',
    '.cc-edit{flex:1;min-height:0;display:flex;background:#fff;position:relative}',
    '.cc-gutter{width:52px;flex:none;padding:14px 8px 14px 0;text-align:left;font:12px/1.75 ui-monospace,SFMono-Regular,Menlo,monospace;',
    '  color:#a8b3c2;background:var(--cc-soft);border-inline-end:1px solid var(--cc-line);overflow:hidden;user-select:none;white-space:pre}',
    '.cc-scroll{position:relative;flex:1;min-width:0;overflow:hidden}',
    '.cc-hl,.cc-ta{margin:0;padding:14px 16px;font:13.5px/1.75 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;',
    '  white-space:pre;tab-size:2;border:0;position:absolute;inset:0;overflow:auto}',
    '.cc-hl{color:#0f172a;pointer-events:none;background:#fff;direction:ltr;text-align:left;unicode-bidi:isolate}',
    '.cc-ta{background:transparent;color:transparent;caret-color:var(--cc-accent);resize:none;outline:none;direction:ltr;text-align:left}',
    '.cc-ta::selection{background:color-mix(in srgb,var(--cc-accent) 24%,transparent)}',
    '.cc-t-comment{color:#8b98a9;font-style:italic}.cc-t-string{color:#0a7d4f}.cc-t-num{color:#b45309}',
    '.cc-t-kw{color:#9333ea;font-weight:600}.cc-t-lit{color:#0e7490}.cc-t-fn{color:#1d4ed8}',
    '.cc-t-tag{color:#be123c}.cc-t-attr{color:#0f766e}.cc-t-punct{color:#64748b}.cc-t-prop{color:#0f766e}',
    '.cc-t-sel{color:#be123c}.cc-t-meta{color:#a16207}.cc-t-var{color:#c2410c}.cc-t-at{color:#9333ea}',
    '.cc-t-key{color:#0f766e}.cc-t-deco{color:#9333ea}.cc-t-pre{color:#a16207}',
    '.cc-findbar{display:flex;align-items:center;gap:6px;padding:8px 10px;border-top:1px solid var(--cc-line);background:var(--cc-soft)}',
    '.cc-findbar[hidden]{display:none}',
    '.cc-findbar input{flex:1;min-width:0;font:inherit;font-size:12.5px;padding:6px 10px;border:1px solid var(--cc-line);border-radius:8px;background:#fff}',
    '.cc-findinfo{font-size:11.5px;color:var(--cc-dim);white-space:nowrap}',
    '.cc-devices{display:flex;align-items:center;gap:6px;padding:8px 10px;border-bottom:1px solid var(--cc-line);background:var(--cc-soft);flex-wrap:wrap}',
    '.cc-devices input[type=range]{flex:1;min-width:90px;accent-color:var(--cc-accent)}',
    '.cc-stage{flex:1;min-height:0;overflow:auto;background:#f1f3f5;padding:14px;display:flex;justify-content:center}',
    '.cc-frame{width:100%;max-width:100%;background:#fff;border-radius:10px;box-shadow:0 2px 10px rgba(15,23,42,.12);overflow:hidden;',
    '  transition:width .18s ease;display:flex;flex-direction:column;min-height:320px}',
    '.cc-frame iframe{width:100%;flex:1;border:0;display:block;min-height:320px;background:#fff}',
    '.cc-console{font:12.5px/1.7 ui-monospace,Menlo,monospace;background:#0b1220;color:#d6e2f0;padding:12px 14px;border-radius:10px;',
    '  white-space:pre-wrap;direction:ltr;text-align:left;min-height:120px;max-height:100%}',
    '.cc-console .o{color:#d6e2f0}.cc-console .e{color:#fca5a5}.cc-console .n{color:#93c5fd;font-style:italic}',
    '.cc-tabs{display:flex;flex:none;border-top:1px solid var(--cc-line);background:var(--cc-bg)}',
    '.cc-tabs button{flex:1;font:inherit;font-size:13px;font-weight:700;color:var(--cc-dim);background:transparent;border:0;padding:13px 8px;',
    '  cursor:pointer;border-top:2px solid transparent;transition:.15s}',
    '.cc-tabs button[data-on="1"]{color:var(--cc-accent);border-top-color:var(--cc-accent);background:color-mix(in srgb,var(--cc-accent) 6%,#fff)}',
    '.cc-toolgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px;padding:14px;overflow:auto}',
    '.cc-tool{border:1px solid var(--cc-line);border-radius:12px;padding:12px;background:#fff}',
    '.cc-tool h4{margin:0 0 4px;font-size:12.5px}',
    '.cc-tool p{margin:0 0 9px;font-size:11.5px;color:var(--cc-dim);line-height:1.6}',
    '.cc-tool input{width:100%;font:inherit;font-size:12px;padding:6px 8px;border:1px solid var(--cc-line);border-radius:8px;margin-bottom:6px}',
    '.cc-toast{position:absolute;bottom:14px;left:50%;transform:translateX(-50%);background:#0f172a;color:#fff;font-size:12px;',
    '  padding:8px 14px;border-radius:999px;opacity:0;transition:.2s;pointer-events:none;z-index:5}',
    '.cc-toast.on{opacity:1}',
    '.cc-tree{font:12.5px/1.8 ui-monospace,Menlo,monospace;direction:ltr;text-align:left;padding:14px;color:#0f172a;overflow:auto}',
    '.cc-tree .k{color:#0f766e}.cc-tree .s{color:#0a7d4f}.cc-tree .n{color:#b45309}'
  ].join('\n');

  var injected = false;
  function ensureStyle() {
    if (injected || typeof document === 'undefined') return;
    injected = true;
    var tag = document.createElement('style');
    tag.setAttribute('data-corecode', '1');
    tag.textContent = CSS;
    document.head.appendChild(tag);
  }

  // بيقبل عنصر جاهز أو محدد نصي زي '#editor' أو '.box'
  function node(host) {
    if (!host) return null;
    if (typeof host === 'string') return document.querySelector(host);
    return host;
  }

  function el(tag, cls, html) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (html != null) node.innerHTML = html;
    return node;
  }

  function toast(host, text) {
    var t = host.querySelector('.cc-toast');
    if (!t) { t = el('div', 'cc-toast'); host.appendChild(t); }
    t.textContent = text;
    t.classList.add('on');
    clearTimeout(t.__timer);
    t.__timer = setTimeout(function () { t.classList.remove('on'); }, 1800);
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text);
    var ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta);
    return Promise.resolve();
  }

  function download(text, name, lang) {
    var mimes = { html: 'text/html', css: 'text/css', js: 'text/javascript', json: 'application/json', xml: 'application/xml', php: 'application/x-httpd-php' };
    var blob = new Blob([text], { type: (mimes[lang] || 'text/plain') + ';charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name || ('file.' + extOf(lang));
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  // ------------------------------------------------------- بناء المعاينة
  function demoDoc(css) {
    return '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width,initial-scale=1"><style>' + css + '</style></head>' +
      '<body style="font-family:system-ui,-apple-system,Segoe UI,sans-serif;padding:20px;line-height:1.7;color:#0f172a">' +
      '<h1>عنوان تجريبي</h1><p>فقرة بتظهر عشان تشوف التنسيق شغال على النص العربي والإنجليزي.</p>' +
      '<button>زر تجريبي</button><div class="card" style="margin-top:14px;padding:14px;border:1px solid #ddd;border-radius:12px">' +
      '<h2>كارت</h2><p>نص جوّه الكارت.</p></div></body></html>';
  }

  function jsDoc(code) {
    var bridge = 'var send=function(t,a){try{var m=Array.prototype.map.call(a,function(x){try{return typeof x==="object"&&x!==null?JSON.stringify(x):String(x)}catch(e){return String(x)}}).join(" ");parent.postMessage({__cc:1,t:t,m:m},"*")}catch(e){}};' +
      'console.log=function(){send("log",arguments)};console.info=function(){send("log",arguments)};' +
      'console.warn=function(){send("warn",arguments)};console.error=function(){send("err",arguments)};' +
      'window.onerror=function(m,s,l){send("err",[m+" (سطر "+l+")"])};';
    return '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><style>' +
      'body{font-family:system-ui,sans-serif;padding:14px;color:#0f172a;line-height:1.7}</style></head><body>' +
      '<div id="app"></div><script>' + bridge + '<\/script><script>' + code + '<\/script></body></html>';
  }

  function treeHtml(value, depth) {
    depth = depth || 0;
    if (value === null) return '<span class="n">null</span>';
    if (Array.isArray(value)) {
      if (!value.length) return '[]';
      return '[\n' + value.map(function (v) {
        return '  '.repeat(depth + 1) + treeHtml(v, depth + 1);
      }).join(',\n') + '\n' + '  '.repeat(depth) + ']';
    }
    if (typeof value === 'object') {
      var keys = Object.keys(value);
      if (!keys.length) return '{}';
      return '{\n' + keys.map(function (k) {
        return '  '.repeat(depth + 1) + '<span class="k">"' + esc(k) + '"</span>: ' + treeHtml(value[k], depth + 1);
      }).join(',\n') + '\n' + '  '.repeat(depth) + '}';
    }
    if (typeof value === 'string') return '<span class="s">"' + esc(value) + '"</span>';
    if (typeof value === 'number') return '<span class="n">' + value + '</span>';
    return '<span class="n">' + String(value) + '</span>';
  }

  function xmlTree(node, depth) {
    depth = depth || 0;
    var pad = '  '.repeat(depth);
    if (node.nodeType === 3) {
      var text = node.nodeValue.trim();
      return text ? pad + esc(text) + '\n' : '';
    }
    if (node.nodeType !== 1) return '';
    var attrs = Array.prototype.map.call(node.attributes || [], function (a) {
      return ' <span class="k">' + esc(a.name) + '</span>=<span class="s">"' + esc(a.value) + '"</span>';
    }).join('');
    var kids = Array.prototype.filter.call(node.childNodes, function (c) { return c.nodeType === 1 || (c.nodeType === 3 && c.nodeValue.trim()); });
    if (!kids.length) return pad + '&lt;<span class="k">' + esc(node.nodeName) + '</span>' + attrs + ' /&gt;\n';
    return pad + '&lt;<span class="k">' + esc(node.nodeName) + '</span>' + attrs + '&gt;\n' +
      kids.map(function (k) { return xmlTree(k, depth + 1); }).join('') +
      pad + '&lt;/<span class="k">' + esc(node.nodeName) + '&gt;\n';
  }

  // المعاينة: HTML وCSS وJS بتشتغل حقيقي، JSON وXML بيتعرضوا شجرة،
  // وباقي اللغات بتشغّل محرك المحاكاة وبتعرض الكونسول.
  function buildPreview(code, lang, opts) {
    var info = langInfo(lang);
    var engine = (opts && opts.engine) || info.engine;
    if (engine === 'html') return { mode: 'frame', html: code };
    if (engine === 'css') return { mode: 'frame', html: demoDoc(code) };
    if (engine === 'js') return { mode: 'frame', html: jsDoc(code), bridge: true };
    if (engine === 'json') {
      try {
        var parsed = JSON.parse(code);
        return { mode: 'tree', html: '<pre style="margin:0">' + treeHtml(parsed) + '</pre>' };
      } catch (e) {
        return { mode: 'console', out: [{ type: 'err', text: 'JSON مش سليم: ' + e.message }] };
      }
    }
    if (engine === 'xml') {
      var doc = new DOMParser().parseFromString(code, 'application/xml');
      var err = doc.querySelector('parsererror');
      if (err) return { mode: 'console', out: [{ type: 'err', text: 'XML مش سليم: ' + err.textContent.trim().split('\n')[0] }] };
      return { mode: 'tree', html: '<pre style="margin:0">' + xmlTree(doc.documentElement) + '</pre>' };
    }
    var result = run(code, lang);
    return { mode: 'console', out: result.out };
  }

  function renderConsole(node, out) {
    node.innerHTML = '';
    (out || []).forEach(function (item) {
      var cls = item.type === 'err' ? 'e' : item.type === 'note' ? 'n' : 'o';
      var prefix = item.type === 'err' ? '✕ ' : item.type === 'note' ? '• ' : '';
      // كل سطر في الطباعة بياخد سطره، عشان \n ميبقاش سطر فاضي زيادة.
      var lines = String(item.text).replace(/\n$/, '').split('\n');
      lines.forEach(function (line, index) {
        var row = el('div', cls);
        row.textContent = (index === 0 ? prefix : '') + line;
        node.appendChild(row);
      });
    });
    if (!out || !out.length) node.textContent = 'مفيش مخرجات.';
  }

  // ------------------------------------------------------------ العرض النصي
  function viewer(host, opts) {
    ensureStyle();
    host = node(host);
    if (!host) return null;
    opts = opts || {};
    var lang = opts.lang || detect(opts.title);
    host.innerHTML = '';
    var wrap = el('div', 'cc');
    if (opts.head !== false) {
      var head = el('div', 'cc-head');
      head.appendChild(el('div', 'cc-name', esc(opts.title || 'ملف')));
      head.appendChild(el('div', 'cc-badge', langInfo(lang).name));
      wrap.appendChild(head);
    }
    var pre = el('pre', 'cc-hl');
    pre.style.position = 'static';
    pre.style.padding = '16px 18px';
    pre.style.overflow = 'auto';
    pre.style.flex = '1';
    pre.style.margin = '0';
    pre.innerHTML = highlight(opts.code, lang);
    wrap.appendChild(pre);
    host.appendChild(wrap);
    return wrap;
  }

  // --------------------------------------------------------------- المحرر
  function editor(host, opts) {
    ensureStyle();
    host = node(host);
    if (!host) return null;
    opts = opts || {};
    var lang = opts.lang || detect(opts.title);
    var state = { code: String(opts.code || '') };
    host.innerHTML = '';
    var wrap = el('div', 'cc');
    // المحرر لوحده بيتاخد عرضه كامل جوه أي حاوية
    wrap.style.cssText = 'flex:1;min-width:0;min-height:0;border:0;border-radius:0;box-shadow:none';
    var edit = el('div', 'cc-edit');
    var gutter = el('div', 'cc-gutter');
    var scroll = el('div', 'cc-scroll');
    var pre = el('pre', 'cc-hl');
    var ta = el('textarea', 'cc-ta');
    ta.spellcheck = false;
    ta.value = state.code;
    scroll.appendChild(pre);
    scroll.appendChild(ta);
    edit.appendChild(gutter);
    edit.appendChild(scroll);
    wrap.appendChild(edit);
    host.appendChild(wrap);

    function paint() {
      pre.innerHTML = highlight(ta.value, lang) + '\n';
      var lines = ta.value.split('\n').length;
      var nums = [];
      for (var i = 1; i <= lines; i++) nums.push(i);
      gutter.textContent = nums.join('\n');
      gutter.scrollTop = ta.scrollTop;
    }
    function sync() {
      pre.scrollTop = ta.scrollTop;
      pre.scrollLeft = ta.scrollLeft;
      gutter.scrollTop = ta.scrollTop;
    }
    ta.addEventListener('input', function () {
      state.code = ta.value;
      paint();
      if (opts.onChange) opts.onChange(ta.value);
    });
    ta.addEventListener('scroll', sync);
    ta.addEventListener('keydown', function (e) {
      if (e.key === 'Tab') {
        e.preventDefault();
        var s = ta.selectionStart;
        ta.setRangeText('  ', s, ta.selectionEnd, 'end');
        state.code = ta.value;
        paint();
        if (opts.onChange) opts.onChange(ta.value);
      }
    });
    paint();
    return {
      el: wrap,
      get value() { return ta.value; },
      set value(v) { ta.value = v; state.code = v; paint(); },
      textarea: ta,
      focus: function () { ta.focus(); },
      refresh: paint
    };
  }

  // -------------------------------------------------------- المحرر الكامل
  function mount(host, opts) {
    ensureStyle();
    host = node(host);
    if (!host) { console.warn('CoreCode.mount: العنصر مش موجود'); return null; }
    opts = opts || {};
    var lang = opts.lang || detect(opts.title);
    var info = langInfo(lang);
    var fileName = opts.title || ('file.' + extOf(lang));
    host.innerHTML = '';
    var root = el('div', 'cc');
    root.style.height = opts.height || '640px';

    var head = el('div', 'cc-head');
    head.appendChild(el('div', 'cc-name', esc(fileName)));
    head.appendChild(el('div', 'cc-badge', info.name));
    var actions = el('div', 'cc-actions');
    var copyBtn = el('button', 'cc-btn', 'نسخ');
    var dlBtn = el('button', 'cc-btn', 'تحميل');
    actions.appendChild(copyBtn);
    actions.appendChild(dlBtn);
    var saveBtn = null;
    if (opts.onSave) { saveBtn = el('button', 'cc-btn', 'تنزيل'); actions.appendChild(saveBtn); }
    head.appendChild(actions);
    root.appendChild(head);

    var panes = el('div', 'cc-panes');

    // --- تبويب الكود
    var codePane = el('div', 'cc-pane on');
    codePane.dataset.pane = 'code';
    var toolbar = el('div', 'cc-tools');
    function tool(label, title, handler, id) {
      var b = el('button', 'cc-btn', label);
      if (title) b.title = title;
      if (id) b.dataset.a = id;
      b.addEventListener('click', handler);
      toolbar.appendChild(b);
      return b;
    }
    var pos = el('span', 'cc-pos', 'سطر 1 · 0 حرف');
    var findBar = el('div', 'cc-findbar');
    findBar.hidden = true;
    var findInput = el('input');
    findInput.placeholder = 'ابحث في الكود';
    var findInfo = el('span', 'cc-findinfo');
    var findNext = el('button', 'cc-btn', 'التالي');
    var findClose = el('button', 'cc-btn', 'إغلاق');
    findBar.appendChild(findInput);
    findBar.appendChild(findInfo);
    findBar.appendChild(findNext);
    findBar.appendChild(findClose);
    codePane.appendChild(toolbar);
    var editorHost = el('div');
    editorHost.style.cssText = 'flex:1;min-height:0;display:flex';
    codePane.appendChild(editorHost);
    codePane.appendChild(findBar);
    panes.appendChild(codePane);

    var ed = editor(editorHost, {
      code: opts.code || '',
      lang: lang,
      onChange: function (value) {
        updatePos();
        if (opts.onChange) opts.onChange(value);
      }
    });
    var ta = ed.textarea;

    function updatePos() {
      var upto = ta.value.slice(0, ta.selectionStart);
      var line = upto.split('\n').length;
      var col = upto.length - upto.lastIndexOf('\n');
      pos.textContent = 'سطر ' + line + ' · ' + col + ' حرف · ' + ta.value.split('\n').length + ' سطر';
    }
    ta.addEventListener('keyup', updatePos);
    ta.addEventListener('click', updatePos);
    updatePos();

    tool('↶', 'تراجع', function () { document.execCommand('undo'); });
    tool('↷', 'إعادة', function () { document.execCommand('redo'); });
    tool('A−', 'تصغير الخط', function () { setFont(-1); });
    tool('A+', 'تكبير الخط', function () { setFont(1); });
    var font = 13.5;
    function setFont(step) {
      font = Math.max(10, Math.min(22, font + step));
      ta.style.fontSize = font + 'px';
      var pre = ed.el.querySelector('.cc-hl');
      if (pre) pre.style.fontSize = font + 'px';
    }
    tool('🔍 بحث', 'بحث في الكود', function () {
      findBar.hidden = !findBar.hidden;
      if (!findBar.hidden) findInput.focus();
    });
    tool('تحديد الكل', '', function () { ta.focus(); ta.select(); updatePos(); });
    tool('حذف الكل', '', function () {
      if (!ta.value) return;
      if (!confirm('تحذف كل الكود؟')) return;
      ed.value = '';
      updatePos();
    });

    findNext.addEventListener('click', function () {
      var q = findInput.value;
      if (!q) return;
      var from = ta.selectionEnd || 0;
      var at = ta.value.indexOf(q, from);
      if (at < 0) at = ta.value.indexOf(q, 0);
      if (at < 0) { findInfo.textContent = 'مفيش نتيجة'; return; }
      ta.focus();
      ta.setSelectionRange(at, at + q.length);
      var total = ta.value.split(q).length - 1;
      findInfo.textContent = 'نتيجة عند ' + (at + 1) + ' · الإجمالي ' + total;
      updatePos();
    });
    findInput.addEventListener('keydown', function (e) { if (e.key === 'Enter') findNext.click(); });
    findClose.addEventListener('click', function () { findBar.hidden = true; });

    // --- تبويب المعاينة
    var prevPane = el('div', 'cc-pane');
    prevPane.dataset.pane = 'preview';
    var devices = el('div', 'cc-devices');
    var devMobile = el('button', 'cc-btn', 'موبايل');
    var devTablet = el('button', 'cc-btn', 'تابلت');
    var devDesktop = el('button', 'cc-btn', 'كمبيوتر');
    var slider = el('input');
    slider.type = 'range';
    slider.min = '280';
    slider.max = '100';
    slider.value = '100';
    slider.title = 'عرض المعاينة';
    var refreshBtn = el('button', 'cc-btn', 'تحديث');
    var runBtn = el('button', 'cc-btn', 'تشغيل');
    devices.appendChild(devMobile);
    devices.appendChild(devTablet);
    devices.appendChild(devDesktop);
    devices.appendChild(slider);
    devices.appendChild(runBtn);
    devices.appendChild(refreshBtn);
    prevPane.appendChild(devices);
    var stage = el('div', 'cc-stage');
    var frame = el('div', 'cc-frame');
    var consoleBox = el('div', 'cc-console');
    stage.appendChild(frame);
    prevPane.appendChild(stage);
    panes.appendChild(prevPane);

    function paintPreview() {
      var built = buildPreview(ta.value, lang, opts);
      frame.innerHTML = '';
      stage.innerHTML = '';
      if (built.mode === 'frame') {
        var iframe = el('iframe');
        iframe.setAttribute('title', 'معاينة');
        iframe.setAttribute('sandbox', 'allow-scripts allow-forms allow-modals allow-popups allow-same-origin');
        iframe.srcdoc = built.html;
        frame.appendChild(iframe);
        stage.appendChild(frame);
        if (built.bridge) {
          frame.style.minHeight = '240px';
        }
      } else if (built.mode === 'tree') {
        var tree = el('div', 'cc-tree', built.html);
        tree.style.cssText += 'background:#fff;border-radius:10px;width:100%;box-shadow:0 2px 10px rgba(15,23,42,.12);min-height:320px';
        stage.appendChild(tree);
      } else {
        renderConsole(consoleBox, built.out);
        stage.appendChild(consoleBox);
      }
    }

    window.addEventListener('message', function (event) {
      var data = event.data;
      if (!data || data.__cc !== 1) return;
      if (prevPane.classList.contains('on') === false) return;
      var line = el('div', data.t === 'err' ? 'e' : data.t === 'warn' ? 'n' : 'o');
      line.textContent = (data.t === 'err' ? '✕ ' : '') + data.m;
      consoleBox.appendChild(line);
      if (!consoleBox.parentNode) stage.appendChild(consoleBox);
    });

    function setDevice(width) {
      if (width === 'full') { frame.style.width = '100%'; slider.value = '100'; }
      else { frame.style.width = width + 'px'; slider.value = String(Math.round((width / stage.clientWidth) * 100)); }
      [devMobile, devTablet, devDesktop].forEach(function (b) { b.dataset.on = '0'; });
    }
    devMobile.addEventListener('click', function () { setDevice(390); devMobile.dataset.on = '1'; });
    devTablet.addEventListener('click', function () { setDevice(768); devTablet.dataset.on = '1'; });
    devDesktop.addEventListener('click', function () { setDevice('full'); devDesktop.dataset.on = '1'; });
    slider.addEventListener('input', function () {
      var pct = Number(slider.value);
      frame.style.width = Math.max(280, Math.round((stage.clientWidth * pct) / 100)) + 'px';
    });
    refreshBtn.addEventListener('click', paintPreview);
    runBtn.addEventListener('click', paintPreview);

    // --- تبويب الأدوات
    var toolsPane = el('div', 'cc-pane');
    toolsPane.dataset.pane = 'tools';
    var grid = el('div', 'cc-toolgrid');

    function card(title, text, builder) {
      var box = el('div', 'cc-tool');
      box.appendChild(el('h4', null, title));
      box.appendChild(el('p', null, text));
      builder(box);
      grid.appendChild(box);
      return box;
    }

    card('لصق كود', 'بتلزق اللي في الحافظة في آخر الملف.', function (box) {
      var b = el('button', 'cc-btn', 'لصق من الحافظة');
      b.addEventListener('click', function () {
        if (!navigator.clipboard || !navigator.clipboard.readText) { toast(root, 'المتصفح مش بيسمح بالقراءة'); return; }
        navigator.clipboard.readText().then(function (text) {
          ed.value = ta.value ? ta.value.replace(/\s*$/, '\n') + text : text;
          paintPreview();
          toast(root, 'اتلزق');
        }).catch(function () { toast(root, 'المتصفح رفض القراءة، استخدم Ctrl+V'); });
      });
      box.appendChild(b);
    });

    card('ضغط الكود', 'بيشيل المسافات والتعليقات الزيادة عشان الملف يبقى أصغر.', function (box) {
      var b = el('button', 'cc-btn', 'ضغط');
      b.addEventListener('click', function () {
        var out = minify(ta.value, lang);
        ed.value = out;
        paintPreview();
        toast(root, 'اتضغط: ' + ta.value.length + ' ← ' + out.length + ' حرف');
      });
      box.appendChild(b);
    });

    card('تنسيق', 'بيرجّع الأسطر والمسافات لشكل مرتب.', function (box) {
      var b = el('button', 'cc-btn', 'تنسيق');
      b.addEventListener('click', function () { ed.value = beautify(ta.value); paintPreview(); toast(root, 'اتنسق'); });
      box.appendChild(b);
    });

    card('بحث واستبدال', 'استبدال كل النتائج مرة واحدة.', function (box) {
      var a = el('input');
      a.placeholder = 'ابحث عن';
      var c = el('input');
      c.placeholder = 'استبدل بـ';
      var b = el('button', 'cc-btn', 'استبدال الكل');
      b.addEventListener('click', function () {
        if (!a.value) return;
        var count = ta.value.split(a.value).length - 1;
        ed.value = ta.value.split(a.value).join(c.value);
        paintPreview();
        toast(root, 'اتبدل ' + count + ' مرة');
      });
      box.appendChild(a);
      box.appendChild(c);
      box.appendChild(b);
    });

    card('إحصائيات', 'عدد الأسطر والكلمات والحروف.', function (box) {
      var out = el('p');
      out.style.color = '#0f172a';
      var b = el('button', 'cc-btn', 'احسب');
      b.addEventListener('click', function () {
        var text = ta.value;
        var lines = text.split('\n').length;
        var words = (text.match(/\S+/g) || []).length;
        out.textContent = lines + ' سطر · ' + words + ' كلمة · ' + text.length + ' حرف';
      });
      box.appendChild(b);
      box.appendChild(out);
    });

    card('تحميل الملف', 'بينزّل النسخة اللي في المحرر بنفس الامتداد.', function (box) {
      var b = el('button', 'cc-btn', 'تحميل');
      b.addEventListener('click', function () { download(ta.value, fileName, lang); });
      box.appendChild(b);
    });

    card('اللغة', 'المحرك بيقرا الامتداد وبيختار الأدوات المناسبة.', function (box) {
      var out = el('p');
      out.style.color = '#0f172a';
      out.textContent = info.name + ' · محرك ' + (opts.engine || info.engine);
      box.appendChild(out);
    });

    toolsPane.appendChild(grid);
    panes.appendChild(toolsPane);
    root.appendChild(panes);

    // --- التبويبات السفلية
    var tabs = el('div', 'cc-tabs');
    var tabCode = el('button', null, 'الكود');
    var tabPrev = el('button', null, 'المعاينة');
    var tabTools = el('button', null, 'أدوات');
    tabCode.dataset.tab = 'code';
    tabPrev.dataset.tab = 'preview';
    tabTools.dataset.tab = 'tools';
    tabs.appendChild(tabCode);
    tabs.appendChild(tabPrev);
    tabs.appendChild(tabTools);
    root.appendChild(tabs);

    function showTab(name) {
      [['code', codePane, tabCode], ['preview', prevPane, tabPrev], ['tools', toolsPane, tabTools]].forEach(function (row) {
        var on = row[0] === name;
        row[1].classList.toggle('on', on);
        row[2].dataset.on = on ? '1' : '0';
      });
      if (name === 'preview') paintPreview();
      if (name === 'code') ed.refresh();
    }
    tabCode.addEventListener('click', function () { showTab('code'); });
    tabPrev.addEventListener('click', function () { showTab('preview'); });
    tabTools.addEventListener('click', function () { showTab('tools'); });
    showTab(opts.tab || 'code');

    copyBtn.addEventListener('click', function () { copyText(ta.value); toast(root, 'اتنسخ'); });
    dlBtn.addEventListener('click', function () { download(ta.value, fileName, lang); });
    if (saveBtn) {
      saveBtn.addEventListener('click', function () {
        saveBtn.disabled = true;
        saveBtn.textContent = 'بينزّل…';
        Promise.resolve(opts.onSave(ta.value)).then(function () {
          saveBtn.textContent = 'نزل';
          toast(root, 'النسخة المعدلة نزلت على جهازك');
          setTimeout(function () { saveBtn.disabled = false; saveBtn.textContent = 'تنزيل'; }, 1500);
        }).catch(function () {
          saveBtn.disabled = false;
          saveBtn.textContent = 'حفظ';
          toast(root, 'الحفظ فشل');
        });
      });
    }
    host.appendChild(root);

    return {
      el: root,
      get value() { return ta.value; },
      set value(v) { ed.value = v; },
      preview: paintPreview,
      show: showTab,
      destroy: function () { host.innerHTML = ''; }
    };
  }

  // ----------------------------------------------------------- ضغط وتنسيق
  function minify(code, lang) {
    var info = langInfo(lang);
    if (info.family === 'css') {
      return code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').replace(/\s*([{}:;,>])\s*/g, '$1').trim();
    }
    if (info.family === 'markup') {
      return code.replace(/<!--[\s\S]*?-->/g, '').replace(/>\s+</g, '><').replace(/\s{2,}/g, ' ').trim();
    }
    if (info.family === 'json') {
      try { return JSON.stringify(JSON.parse(code)); } catch (e) { return code; }
    }
    return code
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/^[ \t]*\/\/[^\n]*$/gm, '')
      .replace(/\n\s*\n/g, '\n')
      .split('\n')
      .map(function (l) { return l.trim(); })
      .filter(Boolean)
      .join('\n');
  }

  function beautify(code) {
    var out = '';
    var indent = 0;
    var text = String(code).replace(/\r/g, '');
    text.split('\n').forEach(function (line) {
      var t = line.trim();
      if (!t) { out += '\n'; return; }
      if (/^[}\)\]]/.test(t)) indent = Math.max(0, indent - 1);
      out += '  '.repeat(indent) + t + '\n';
      var opens = (t.match(/[{([]/g) || []).length;
      var closes = (t.match(/[})\]]/g) || []).length;
      indent = Math.max(0, indent + opens - closes);
      if (/^[}\)\]]/.test(t)) indent += 1;
    });
    return out.replace(/\n+$/, '\n');
  }

  // ------------------------------------------------------------- التصدير
  var api = {
    version: VERSION,
    languages: LANGS,
    detect: detect,
    langInfo: langInfo,
    extOf: extOf,
    highlight: highlight,
    viewer: viewer,
    editor: editor,
    preview: function (host, opts) {
      ensureStyle();
      host = node(host);
      if (!host) return null;
      opts = opts || {};
      var built = buildPreview(opts.code || '', opts.lang || detect(opts.title), opts);
      host.innerHTML = '';
      if (built.mode === 'frame') {
        var iframe = el('iframe');
        iframe.style.cssText = 'width:100%;height:100%;border:0;display:block;background:#fff';
        iframe.setAttribute('sandbox', 'allow-scripts allow-forms allow-modals allow-popups allow-same-origin');
        iframe.srcdoc = built.html;
        host.appendChild(iframe);
        return iframe;
      }
      if (built.mode === 'tree') {
        host.innerHTML = '<div class="cc-tree" style="height:100%;overflow:auto">' + built.html + '</div>';
        return host.firstChild;
      }
      var box = el('div', 'cc-console');
      box.style.height = '100%';
      renderConsole(box, built.out);
      host.appendChild(box);
      return box;
    },
    run: run,
    mount: mount,
    minify: minify,
    beautify: beautify
  };

  if (typeof window !== 'undefined') window.CoreCode = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
