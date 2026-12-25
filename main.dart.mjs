// Compiles a dart2wasm-generated main module from `source` which can then
// be instantiated via the `instantiate` method.
//
// `source` needs to be a `Response` object (or promise thereof) e.g. created
// via the `fetch()` JS API.
export async function compileStreaming(source) {
  const builtins = {builtins: ['js-string']};
  return new CompiledApp(
      await WebAssembly.compileStreaming(source, builtins), builtins);
}

// Compiles a dart2wasm-generated wasm module from `bytes` which is then
// instantiable via the `instantiate` method.
export async function compile(bytes) {
  const builtins = {builtins: ['js-string']};
  return new CompiledApp(await WebAssembly.compile(bytes, builtins), builtins);
}

class CompiledApp {
  constructor(module, builtins) {
    this.module = module;
    this.builtins = builtins;
  }

  // The second argument is an options object containing:
  // `loadDeferredModules` is a JS function that takes an array of module names
  //   matching wasm files produced by the dart2wasm compiler. It also takes a
  //   callback that should be invoked for each loaded module with 2 arguments:
  //   (1) the module name, (2) the loaded module in a format supported by
  //   `WebAssembly.compile` or `WebAssembly.compileStreaming`. The callback
  //   returns a Promise that resolves when the module is instantiated.
  //   loadDeferredModules should return a Promise that resolves when all the
  //   modules have been loaded and the callback promises have resolved.
  // `loadDeferredId` is a JS function that takes load ID produced by the
  //   compiler when the `use-load-ids` option is passed. Each load ID maps to
  //   one or more wasm files as specified in the emitted JSON file. It also
  //   takes a callback that should be invoked for each loaded module with 2
  //   arguments: (1) the module name, (2) the loaded module in a format
  //   supported by `WebAssembly.compile` or `WebAssembly.compileStreaming`.
  //   The callback returns a Promise that resolves when the module is
  //   instantiated.
  //   loadDeferredId should return a Promise that resolves when all the
  //   modules have been loaded and the callback promises have resolved.
  async instantiate(additionalImports, {loadDeferredModules, loadDeferredId} = {}) {
    let dartInstance;

    // Prints to the console
    function printToConsole(value) {
      if (typeof dartPrint == "function") {
        dartPrint(value);
        return;
      }
      if (typeof console == "object" && typeof console.log != "undefined") {
        console.log(value);
        return;
      }
      if (typeof print == "function") {
        print(value);
        return;
      }

      throw "Unable to print message: " + value;
    }

    // A special symbol attached to functions that wrap Dart functions.
    const jsWrappedDartFunctionSymbol = Symbol("JSWrappedDartFunction");

    function finalizeWrapper(dartFunction, wrapped) {
      wrapped.dartFunction = dartFunction;
      wrapped[jsWrappedDartFunctionSymbol] = true;
      return wrapped;
    }

    // Imports
    const dart2wasm = {
            AB: x0 => new Int16Array(x0),
      AC: (o, start, length) => new Uint8ClampedArray(o.buffer, o.byteOffset + start, length),
      AD: x0 => x0.screen,
      AE: x0 => new ResizeObserver(x0),
      AF: x0 => x0.key,
      AG: x0 => x0.next(),
      AH: x0 => x0.data,
      AI: x0 => x0.stopPropagation(),
      AJ: x0 => x0.ready,
      AK: x0 => x0.signal,
      AL: x0 => x0.createRange(),
      AM: x0 => x0.baseURI,
      AN: (x0,x1) => { x0.exposureMode = x1 },
      AO: (x0,x1,x2) => x0.readBarcodes(x1,x2),
      AP: x0 => x0.files,
      AQ: x0 => x0.localService,
      AR: (x0,x1) => { x0.text = x1 },
      B: s => printToConsole(s),
      BB: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const getValue = dartInstance.exports.$wasmI16ArrayGet;
        for (let i = 0; i < length; i++) {
          jsArray[jsArrayOffset + i] = getValue(wasmArray, wasmArrayOffset + i);
        }
      },
      BC: (o, start, length) => new Uint8Array(o.buffer, o.byteOffset + start, length),
      BD: o => {
        if (o === null || o === undefined) return 0;
        if (typeof(o) === 'string') return 1;
        return 2;
      },
      BE: (x0,x1) => x0.getPropertyValue(x1),
      BF: x0 => x0.identifier,
      BG: x0 => x0.current(),
      BH: (x0,x1) => { x0.scrollTop = x1 },
      BI: x0 => x0.disabled,
      BJ: x0 => x0.tracks,
      BK: x0 => new WeakRef(x0),
      BL: (x0,x1) => x0.selectNode(x1),
      BM: x0 => x0.hostElement,
      BN: x0 => x0.exposureMode,
      BO: x0 => x0.text,
      BP: x0 => x0.target,
      BQ: x0 => x0.voice,
      BR: (x0,x1) => { x0.text = x1 },
      C: Function.prototype.call.bind(Number.prototype.toString),
      CB: x0 => new Uint16Array(x0),
      CC: (o, start, length) => new Int8Array(o.buffer, o.byteOffset + start, length),
      CD: x0 => x0.tabIndex,
      CE: x0 => globalThis.parseFloat(x0),
      CF: x0 => x0.touches,
      CG: (x0,x1) => new Intl.v8BreakIterator(x0,x1),
      CH: (x0,x1,x2) => x0.setSelectionRange(x1,x2),
      CI: (x0,x1) => { x0.min = x1 },
      CJ: () => globalThis.window.ImageDecoder,
      CK: x0 => x0.deref(),
      CL: x0 => x0.getSelection(),
      CM: x0 => x0.location,
      CN: (x0,x1) => { x0.focusMode = x1 },
      CO: x0 => x0.format,
      CP: (x0,x1) => x0.replaceChildren(x1),
      CQ: () => globalThis.removeSplashFromWeb(),
      CR: x0 => x0.trustedTypes,
      D: Function.prototype.call.bind(BigInt.prototype.toString),
      DB: x0 => new Int32Array(x0),
      DC: (x0,x1) => x0.querySelector(x1),
      DD: (x0,x1) => x0.contains(x1),
      DE: (x0,x1) => x0.getComputedStyle(x1),
      DF: x0 => x0.pressure,
      DG: x0 => x0.v8BreakIterator,
      DH: (x0,x1) => { x0.value = x1 },
      DI: (x0,x1) => { x0.max = x1 },
      DJ: (o, p) => p in o,
      DK: () => globalThis.WeakRef,
      DL: x0 => x0.removeAllRanges(),
      DM: (x0,x1) => x0.getModifierState(x1),
      DN: x0 => x0.focusMode,
      DO: x0 => x0.bytes,
      DP: x0 => x0.click(),
      DQ: x0 => x0.message,
      DR: x0 => x0.firstChild,
      E: (exn) => {
        let stackString = exn.toString();
        let frames = stackString.split('\n');
        let drop = 4;
        if (frames[0].startsWith('Error')) {
            drop += 1;
        }
        return frames.slice(drop).join('\n');
      },
      EB: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const getValue = dartInstance.exports.$wasmI32ArrayGet;
        for (let i = 0; i < length; i++) {
          jsArray[jsArrayOffset + i] = getValue(wasmArray, wasmArrayOffset + i);
        }
      },
      EC: (x0,x1) => x0.item(x1),
      ED: x0 => x0.activeElement,
      EE: x0 => x0.documentElement,
      EF: x0 => x0.tiltY,
      EG: () => globalThis.Intl,
      EH: (x0,x1,x2) => x0.setSelectionRange(x1,x2),
      EI: (x0,x1) => { x0.disabled = x1 },
      EJ: x0 => x0.groups,
      EK: (o, offsetInBytes, lengthInBytes) => {
        var dst = new ArrayBuffer(lengthInBytes);
        new Uint8Array(dst).set(new Uint8Array(o, offsetInBytes, lengthInBytes));
        return new DataView(dst);
      },
      EL: (x0,x1) => x0.addRange(x1),
      EM: x0 => x0.metaKey,
      EN: x0 => x0.enumerateDevices(),
      EO: x0 => x0.y,
      EP: (x0,x1) => { x0.accept = x1 },
      EQ: x0 => x0.code,
      ER: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      F: () => new Error().stack,
      FB: x0 => new Uint32Array(x0),
      FC: x0 => x0.length,
      FD: x0 => x0.parentNode,
      FE: x0 => x0.computedStyleMap(),
      FF: x0 => x0.tiltX,
      FG: (x0,x1) => x0.segment(x1),
      FH: (x0,x1) => { x0.value = x1 },
      FI: (x0,x1) => { x0.scrollLeft = x1 },
      FJ: x0 => globalThis.noesiaLista(x0),
      FK: (a, s, e) => a.slice(s, e),
      FL: () => globalThis.window,
      FM: x0 => x0.altKey,
      FN: x0 => x0.deviceId,
      FO: x0 => x0.x,
      FP: (x0,x1) => { x0.multiple = x1 },
      FQ: () => globalThis.Notification.requestPermission(),
      FR: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      G: s => JSON.stringify(s),
      GB: x0 => new Float32Array(x0),
      GC: (x0,x1) => x0.querySelectorAll(x1),
      GD: x0 => x0.tagName,
      GE: (x0,x1) => x0.get(x1),
      GF: x0 => x0.pointerType,
      GG: x0 => x0.index,
      GH: s => {
        if (/[[\]{}()*+?.\\^$|]/.test(s)) {
            s = s.replace(/[[\]{}()*+?.\\^$|]/g, '\\$&');
        }
        return s;
      },
      GI: (x0,x1) => { x0.spellcheck = x1 },
      GJ: () => {
        return typeof process != "undefined" &&
               Object.prototype.toString.call(process) == "[object process]" &&
               process.platform == "win32"
      },
      GK: (x0,x1) => new WebSocket(x0,x1),
      GL: (x0,x1) => { x0.innerText = x1 },
      GM: x0 => x0.ctrlKey,
      GN: x0 => x0.kind,
      GO: x0 => x0.bottomLeft,
      GP: (x0,x1) => { x0.type = x1 },
      GQ: (x0,x1) => x0.register(x1),
      GR: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      H: Function.prototype.call.bind(Number.prototype.toString),
      HB: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const getValue = dartInstance.exports.$wasmF32ArrayGet;
        for (let i = 0; i < length; i++) {
          jsArray[jsArrayOffset + i] = getValue(wasmArray, wasmArrayOffset + i);
        }
      },
      HC: (x0,x1) => x0.getAttribute(x1),
      HD: x0 => x0.target,
      HE: (o, p) => p in o,
      HF: x0 => x0.pointerId,
      HG: x0 => x0.next(),
      HH: x0 => x0.value,
      HI: (x0,x1) => { x0.disabled = x1 },
      HJ: () => {
        // On browsers return `globalThis.location.href`
        if (globalThis.location != null) {
          return globalThis.location.href;
        }
        return null;
      },
      HK: x0 => x0.reason,
      HL: x0 => x0.offsetY,
      HM: x0 => x0.isComposing,
      HN: x0 => x0.mediaDevices,
      HO: x0 => x0.bottomRight,
      HP: (x0,x1) => x0.getAttribute(x1),
      HQ: (x0,x1) => ({vapidKey: x0,serviceWorkerRegistration: x1}),
      HR: x0 => x0.parentNode,
      I: Function.prototype.call.bind(String.prototype.indexOf),
      IB: x0 => new Float64Array(x0),
      IC: x0 => x0.remove(),
      ID: x0 => x0.clientY,
      IE: (x0,x1) => { x0.textContent = x1 },
      IF: x0 => x0.getCoalescedEvents(),
      IG: x0 => x0.value,
      IH: x0 => x0.selectionDirection,
      II: (x0,x1) => x0.transferFromImageBitmap(x1),
      IJ: x0 => x0.nextSibling,
      IK: x0 => x0.code,
      IL: x0 => x0.offsetX,
      IM: x0 => x0.code,
      IN: x0 => x0.facingMode,
      IO: x0 => x0.topRight,
      IP: (x0,x1) => x0.debug(x1),
      IQ: (x0,x1) => globalThis.firebase_messaging.getToken(x0,x1),
      IR: (x0,x1,x2) => x0.removeEventListener(x1,x2),
      J: (s, p, i) => s.lastIndexOf(p, i),
      JB: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const getValue = dartInstance.exports.$wasmF64ArrayGet;
        for (let i = 0; i < length; i++) {
          jsArray[jsArrayOffset + i] = getValue(wasmArray, wasmArrayOffset + i);
        }
      },
      JC: (x0,x1) => x0.appendChild(x1),
      JD: x0 => x0.clientX,
      JE: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      JF: (x0,x1) => x0.getModifierState(x1),
      JG: x0 => x0.done,
      JH: x0 => x0.selectionStart,
      JI: (x0,x1) => x0.getContext(x1),
      JJ: (x0,x1) => x0.debug(x1),
      JK: (x0,x1,x2,x3) => x0.addEventListener(x1,x2,x3),
      JL: x0 => x0.button,
      JM: x0 => x0.repeat,
      JN: x0 => x0.mediaDevices,
      JO: x0 => x0.topLeft,
      JP: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      JQ: x0 => x0.serviceWorker,
      JR: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      K: (exn) => {
        if (exn instanceof Error) {
          return exn.stack;
        } else {
          return null;
        }
      },
      KB: x0 => new ArrayBuffer(x0),
      KC: (x0,x1) => x0.append(x1),
      KD: (x0,x1,x2) => x0.setAttribute(x1,x2),
      KE: x0 => x0.matches,
      KF: s => s.trimLeft(),
      KG: (o, m, a) => o[m].apply(o, a),
      KH: x0 => x0.selectionEnd,
      KI: (x0,x1) => { x0.height = x1 },
      KJ: (x0,x1) => x0.createElement(x1),
      KK: (x0,x1,x2,x3) => x0.removeEventListener(x1,x2,x3),
      KL: x0 => x0.classList,
      KM: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      KN: () => globalThis.BarcodeDetector.getSupportedFormats(),
      KO: x0 => x0.position,
      KP: x0 => ({createScriptURL: x0}),
      KQ: x0 => x0.link,
      KR: (x0,x1) => { x0.draggable = x1 },
      L: o => o === undefined,
      LB: (x0,x1,x2) => new Uint8Array(x0,x1,x2),
      LC: (x0,x1,x2,x3) => x0.setProperty(x1,x2,x3),
      LD: x0 => x0.getBoundingClientRect(),
      LE: (x0,x1) => x0.matchMedia(x1),
      LF: (x0,x1) => x0[x1],
      LG: x0 => x0.iterator,
      LH: x0 => x0.value,
      LI: (x0,x1) => { x0.width = x1 },
      LJ: (x0,x1,x2) => x0.setAttribute(x1,x2),
      LK: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      LL: (x0,x1) => { x0.height = x1 },
      LM: x0 => x0.userAgent,
      LN: (x0,x1) => x0.call(x1),
      LO: x0 => x0.isValid,
      LP: (x0,x1,x2) => x0.createPolicy(x1,x2),
      LQ: x0 => x0.analyticsLabel,
      LR: x0 => x0.length,
      M: o => String(o),
      MB: (x0,x1,x2) => new DataView(x0,x1,x2),
      MC: x0 => x0.style,
      MD: (ms, c) =>
      setTimeout(() => dartInstance.exports.$invokeCallback(c),ms),
      ME: x0 => x0.matches,
      MF: x0 => x0.index,
      MG: () => globalThis.Symbol,
      MH: x0 => x0.selectionDirection,
      MI: x0 => x0.height,
      MJ: (x0,x1) => x0.append(x1),
      MK: (o, t) => typeof o === t,
      ML: (x0,x1) => { x0.width = x1 },
      MM: (x0,x1,x2,x3) => x0.open(x1,x2,x3),
      MN: x0 => x0.reset,
      MO: (x0,x1,x2,x3) => ({formats: x0,tryHarder: x1,tryRotate: x2,tryInvert: x3}),
      MP: (x0,x1) => x0.createScriptURL(x1),
      MQ: x0 => x0.image,
      MR: x0 => x0.getReader(),
      N: (c) =>
      queueMicrotask(() => dartInstance.exports.$invokeCallback(c)),
      NB: (o, p) => o[p],
      NC: x0 => x0.debugShowSemanticsNodes,
      ND: s => new Date(s * 1000).getTimezoneOffset() * 60,
      NE: o => typeof o === 'function' && o[jsWrappedDartFunctionSymbol] === true,
      NF: s => s.toUpperCase(),
      NG: (x0,x1) => new Intl.Segmenter(x0,x1),
      NH: x0 => x0.selectionStart,
      NI: x0 => x0.width,
      NJ: x0 => x0.isConnected,
      NK: x0 => x0.data,
      NL: x0 => x0.style,
      NM: (x0,x1) => x0.key(x1),
      NN: x0 => x0.stopContinuousDecode,
      NO: (x0,x1,x2) => ({tryHarder: x0,tryRotate: x1,tryInvert: x2}),
      NP: (x0,x1) => { x0.nonce = x1 },
      NQ: x0 => x0.body,
      NR: x0 => x0.value,
      O: (x0,x1) => x0.didCreateEngineInitializer(x1),
      OB: (o) => new DataView(o.buffer, o.byteOffset, o.byteLength),
      OC: o => o,
      OD: Date.now,
      OE: f => f.dartFunction,
      OF: x0 => x0.pop(),
      OG: x0 => x0.Segmenter,
      OH: x0 => x0.selectionEnd,
      OI: x0 => x0.rasterEndMilliseconds,
      OJ: (o, p, v) => o[p] = v,
      OK: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      OL: x0 => x0.sheet,
      OM: x0 => x0.length,
      ON: (wasmFunction,f) => finalizeWrapper(f, function(x0,x1) { return wasmFunction(f,arguments.length,x0,x1) }),
      OO: () => globalThis.ZXingWASM,
      OP: (x0,x1) => x0.querySelectorAll(x1),
      OQ: x0 => x0.title,
      OR: x0 => x0.done,
      P: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      PB: Function.prototype.call.bind(Object.getOwnPropertyDescriptor(DataView.prototype, 'byteLength').get),
      PC: o => {
        if (o === undefined || o === null) return 0;
        if (typeof o === 'boolean') return 1;
        return 2;
      },
      PD: (handle) => clearTimeout(handle),
      PE: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      PF: x0 => x0.flags,
      PG: x0 => x0.buffer,
      PH: x0 => x0.keyCode,
      PI: x0 => x0.rasterStartMilliseconds,
      PJ: () => new Array(),
      PK: (x0,x1,x2) => x0.close(x1,x2),
      PL: x0 => x0.head,
      PM: (x0,x1) => x0.canShare(x1),
      PN: (x0,x1,x2,x3) => x0.call(x1,x2,x3),
      PO: (x0,x1) => { x0.height = x1 },
      PP: (x0,x1) => x0.item(x1),
      PQ: x0 => x0.fcmOptions,
      PR: x0 => x0.read(),
      Q: (wasmFunction,f) => finalizeWrapper(f, function() { return wasmFunction(f,arguments.length) }),
      QB: o => o.byteOffset,
      QC: (x0,x1) => x0.warn(x1),
      QD: (x0,x1) => x0.closest(x1),
      QE: (wasmFunction,f) => finalizeWrapper(f, function(x0,x1) { return wasmFunction(f,arguments.length,x0,x1) }),
      QF: (a, s) => a.join(s),
      QG: x0 => x0.wasmMemory,
      QH: (x0,x1) => x0.scrollIntoView(x1),
      QI: x0 => x0.imageBitmaps,
      QJ: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      QK: (x0,x1) => x0.close(x1),
      QL: () => globalThis.document,
      QM: (x0,x1) => x0.share(x1),
      QN: x0 => x0.text,
      QO: (x0,x1) => { x0.width = x1 },
      QP: x0 => x0.nonce,
      QQ: x0 => x0.notification,
      QR: x0 => x0.body,
      R: (x0,x1) => ({initializeEngine: x0,autoStart: x1}),
      RB: o => o.buffer,
      RC: x0 => x0.console,
      RD: x0 => x0.bottom,
      RE: (p, s, f) => p.then(s, (e) => f(e, e === undefined)),
      RF: (x0,x1) => x0.error(x1),
      RG: () => globalThis.window._flutter_skwasmInstance,
      RH: x0 => x0.multiViewEnabled,
      RI: x0 => x0.canvasKitMaximumSurfaces,
      RJ: (x0,x1,x2) => x0.addEventListener(x1,x2),
      RK: x0 => x0.close(),
      RL: x0 => x0.effectiveType,
      RM: x0 => x0.message,
      RN: x0 => x0.barcodeFormat,
      RO: x0 => x0.height,
      RP: x0 => x0.length,
      RQ: x0 => x0.messageId,
      RR: (x0,x1) => new OffscreenCanvas(x0,x1),
      S: (wasmFunction,f) => finalizeWrapper(f, function(x0,x1) { return wasmFunction(f,arguments.length,x0,x1) }),
      SB: Function.prototype.call.bind(DataView.prototype.getUint8),
      SC: () => globalThis.window,
      SD: x0 => x0.top,
      SE: (o, i) => o[i],
      SF: () => globalThis.console,
      SG: () => new TextDecoder(),
      SH: (x0,x1) => x0.replaceWith(x1),
      SI: (a, i) => a.splice(i, 1),
      SJ: (x0,x1) => x0.closest(x1),
      SK: (x0,x1) => x0.send(x1),
      SL: x0 => x0.saveData,
      SM: (x0,x1) => ({files: x0,text: x1}),
      SN: x0 => x0.rawBytes,
      SO: x0 => x0.width,
      SP: x0 => x0.document,
      SQ: x0 => x0.from,
      SR: x0 => x0.assetBase,
      T: x0 => new Promise(x0),
      TB: (b, o) => new DataView(b, o),
      TC: (o, c) => o instanceof c,
      TD: x0 => x0.right,
      TE: o => o.length,
      TF: s => s.trimRight(),
      TG: (d, digits) => d.toFixed(digits),
      TH: (x0,x1) => { x0.type = x1 },
      TI: (a, l) => a.length = l,
      TJ: x0 => x0.tagName,
      TK: x0 => x0.readyState,
      TL: () => globalThis.navigator.connection,
      TM: x0 => ({files: x0}),
      TN: x0 => x0.y,
      TO: x0 => ({willReadFrequently: x0}),
      TP: (x0,x1) => { x0.src = x1 },
      TQ: x0 => x0.collapseKey,
      TR: x0 => x0.loader,
      U: (x0,x1,x2) => x0.call(x1,x2),
      UB: (b, o, l) => new DataView(b, o, l),
      UC: (x0,x1) => x0.exec(x1),
      UD: x0 => x0.left,
      UE: o => {
        if (o === undefined) return 1;
        var type = typeof o;
        if (type === 'boolean') return 2;
        if (type === 'number') return 3;
        if (type === 'string') return 4;
        if (o instanceof Array) return 5;
        if (ArrayBuffer.isView(o)) {
          if (o instanceof Int8Array) return 6;
          if (o instanceof Uint8Array) return 7;
          if (o instanceof Uint8ClampedArray) return 8;
          if (o instanceof Int16Array) return 9;
          if (o instanceof Uint16Array) return 10;
          if (o instanceof Int32Array) return 11;
          if (o instanceof Uint32Array) return 12;
          if (o instanceof Float32Array) return 13;
          if (o instanceof Float64Array) return 14;
          if (o instanceof DataView) return 15;
        }
        if (o instanceof ArrayBuffer) return 16;
        // Feature check for `SharedArrayBuffer` before doing a type-check.
        if (globalThis.SharedArrayBuffer !== undefined &&
            o instanceof SharedArrayBuffer) {
            return 17;
        }
        if (o instanceof Promise) return 18;
        return 19;
      },
      UF: x0 => x0.blur(),
      UG: x0 => x0.maxHeight,
      UH: (x0,x1) => { x0.className = x1 },
      UI: a => a.pop(),
      UJ: x0 => x0.activeElement,
      UK: (x0,x1) => { x0.binaryType = x1 },
      UL: x0 => x0.createGain(),
      UM: x0 => ({text: x0}),
      UN: x0 => x0.x,
      UO: (x0,x1,x2) => x0.getContext(x1,x2),
      UP: x0 => x0.trustedTypes,
      UQ: x0 => x0.data,
      UR: () => globalThis._flutter,
      V: (constructor, args) => {
        const factoryFunction = constructor.bind.apply(
            constructor, [null, ...args]);
        return new factoryFunction();
      },
      VB: Function.prototype.call.bind(DataView.prototype.getFloat64),
      VC: x0 => x0.length,
      VD: x0 => x0.clientY,
      VE: x0 => x0.language,
      VF: x0 => x0.button,
      VG: x0 => x0.maxWidth,
      VH: (x0,x1) => { x0.tabIndex = x1 },
      VI: (x0,x1) => x0.getRandomValues(x1),
      VJ: () => globalThis.window,
      VK: (a, l) => a.length = l,
      VL: (x0,x1) => x0.connect(x1),
      VM: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      VN: x0 => x0.resultPoints,
      VO: () => new BarcodeDetector(),
      VP: () => globalThis.console,
      VQ: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      W: x0 => new Array(x0),
      WB: o => {
        if (o === null || o === undefined) return 0;
        if (o instanceof Float64Array) return 1;
        return 2;
      },
      WC: (x0,x1) => { x0.lastIndex = x1 },
      WD: x0 => x0.clientX,
      WE: (x0,x1,x2,x3) => x0.register(x1,x2,x3),
      WF: x0 => x0.innerHeight,
      WG: x0 => x0.minHeight,
      WH: (x0,x1) => { x0.name = x1 },
      WI: () => globalThis.crypto,
      WJ: x0 => x0.head,
      WK: Function.prototype.call.bind(DataView.prototype.getBigUint64),
      WL: x0 => x0.createBufferSource(),
      WM: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      WN: x0 => x0.message,
      WO: x0 => ({formats: x0}),
      WP: x0 => x0.trustedTypes,
      WQ: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      X: o => [o],
      XB: Function.prototype.call.bind(DataView.prototype.setFloat64),
      XC: (s, m) => {
        try {
          return new RegExp(s, m);
        } catch (e) {
          return String(e);
        }
      },
      XD: x0 => x0.changedTouches,
      XE: () => globalThis.window.FinalizationRegistry,
      XF: x0 => x0.innerWidth,
      XG: x0 => x0.minWidth,
      XH: (x0,x1) => { x0.placeholder = x1 },
      XI: l => new DataView(new ArrayBuffer(l)),
      XJ: (x0,x1) => { x0.crossOrigin = x1 },
      XK: o => o.byteLength,
      XL: x0 => x0.start(),
      XM: (x0,x1) => { x0.type = x1 },
      XN: x0 => x0.videoElement,
      XO: x0 => new BarcodeDetector(x0),
      XP: (wasmFunction,f) => finalizeWrapper(f, function() { return wasmFunction(f,arguments.length) }),
      XQ: (x0,x1) => ({next: x0,error: x1}),
      Y: (o0, o1) => [o0, o1],
      YB: (t, s) => t.set(s),
      YC: o => o instanceof RegExp,
      YD: x0 => x0.offsetY,
      YE: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      YF: x0 => x0.height,
      YG: x0 => x0.debugSkipFontRetryDelay,
      YH: (x0,x1) => { x0.autocomplete = x1 },
      YI: (map, o, v) => map.set(o, v),
      YJ: (x0,x1) => { x0.src = x1 },
      YK: () => new FileReader(),
      YL: x0 => x0.resume(),
      YM: (o) => {
        const typeofValue = typeof o;
        return (typeofValue === 'object') ||
            typeofValue === 'function';
      },
      YN: x0 => x0.decodeContinuously,
      YO: (x0,x1) => x0.detect(x1),
      YP: x0 => { globalThis.onGoogleLibraryLoad = x0 },
      YQ: (x0,x1) => globalThis.firebase_messaging.onMessage(x0,x1),
      Z: (o0, o1, o2) => [o0, o1, o2],
      ZB: Function.prototype.call.bind(DataView.prototype.setFloat32),
      ZC: (string, times) => string.repeat(times),
      ZD: x0 => x0.offsetX,
      ZE: x0 => new window.FinalizationRegistry(x0),
      ZF: x0 => x0.width,
      ZG: x0 => x0.status,
      ZH: (x0,x1) => { x0.name = x1 },
      ZI: (map, o) => map.get(o),
      ZJ: (x0,x1) => { x0.async = x1 },
      ZK: (x0,x1) => x0.readAsArrayBuffer(x1),
      ZL: x0 => x0.state,
      ZM: x0 => x0.getTracks(),
      ZN: (x0,x1) => new ZXing.BrowserMultiFormatReader(x0,x1),
      ZO: x0 => x0.rawValue,
      ZP: x0 => x0.lang,
      ZQ: x0 => globalThis.firebase_messaging.getMessaging(x0),
      a: (o0, o1, o2, o3) => [o0, o1, o2, o3],
      aB: Function.prototype.call.bind(DataView.prototype.getFloat32),
      aC: x0 => x0.dotAll,
      aD: x0 => x0.type,
      aE: (x0,x1) => x0.unregister(x1),
      aF: x0 => x0.clientHeight,
      aG: (x0,x1,x2) => x0.set(x1,x2),
      aH: (x0,x1) => { x0.placeholder = x1 },
      aI: () => new WeakMap(),
      aJ: (x0,x1) => { x0.display = x1 },
      aK: x0 => x0.result,
      aL: (x0,x1) => { x0.loop = x1 },
      aM: x0 => x0.stop(),
      aN: (x0,x1) => ({width: x0,height: x1}),
      aO: x0 => x0.format,
      aP: x0 => x0.getVoices(),
      aQ: x0 => globalThis.firebase_core.getApp(x0),
      b: (x0,x1,x2) => { x0[x1] = x2 },
      bB: o => {
        if (o === null || o === undefined) return 0;
        if (o instanceof Float32Array) return 1;
        return 2;
      },
      bC: x0 => x0.unicode,
      bD: x0 => x0.maxTouchPoints,
      bE: (x0,x1) => x0.contains(x1),
      bF: x0 => x0.clientWidth,
      bG: x0 => x0.arrayBuffer(),
      bH: (x0,x1) => { x0.action = x1 },
      bI: (x0,x1) => x0.revokeObjectURL(x1),
      bJ: (x0,x1) => { x0.className = x1 },
      bK: () => new XMLHttpRequest(),
      bL: (x0,x1) => { x0.buffer = x1 },
      bM: (x0,x1) => { x0.transform = x1 },
      bN: (x0,x1,x2) => ({width: x0,height: x1,facingMode: x2}),
      bO: x0 => x0.y,
      bP: () => globalThis.speechSynthesis,
      bQ: () => globalThis.firebase_core.getApp(),
      c: o => o,
      cB: Function.prototype.call.bind(DataView.prototype.getUint32),
      cC: x0 => x0.ignoreCase,
      cD: x0 => x0.platform,
      cE: (s) => +s,
      cF: (x0,x1) => { x0.content = x1 },
      cG: o => {
        if (o === null || o === undefined) return 0;
        if (o instanceof ArrayBuffer) return 1;
        if (globalThis.SharedArrayBuffer !== undefined &&
            o instanceof SharedArrayBuffer) {
          return 2;
        }
        return 3;
      },
      cH: (x0,x1) => { x0.method = x1 },
      cI: (x0,x1) => { x0.src = x1 },
      cJ: () => globalThis.document,
      cK: (x0,x1,x2,x3) => x0.open(x1,x2,x3),
      cL: x0 => x0.destination,
      cM: x0 => x0.getVideoTracks(),
      cN: x0 => x0.facingMode,
      cO: x0 => x0.x,
      cP: (x0,x1) => { x0.pitch = x1 },
      cQ: (x0,x1,x2) => globalThis.firebase_core.registerVersion(x0,x1,x2),
      d: (o, p) => o[p],
      dB: o => {
        if (o === null || o === undefined) return 0;
        if (o instanceof Uint32Array) return 1;
        return 2;
      },
      dC: x0 => x0.multiline,
      dD: x0 => x0.body,
      dE: s => {
        if (!/^\s*[+-]?(?:Infinity|NaN|(?:\.\d+|\d+(?:\.\d*)?)(?:[eE][+-]?\d+)?)\s*$/.test(s)) {
          return NaN;
        }
        return parseFloat(s);
      },
      dF: (x0,x1) => { x0.name = x1 },
      dG: (x0,x1) => x0.fetch(x1),
      dH: (x0,x1) => { x0.noValidate = x1 },
      dI: (x0,x1,x2,x3,x4) => globalThis.createImageBitmap(x0,x1,x2,x3,x4),
      dJ: (x0,x1) => { x0.textAlign = x1 },
      dK: x0 => x0.send(),
      dL: (x0,x1) => { x0.value = x1 },
      dM: x0 => x0.getSettings(),
      dN: x0 => x0.height,
      dO: x0 => x0.cornerPoints,
      dP: (x0,x1) => { x0.volume = x1 },
      dQ: x0 => x0.sessionStorage,
      e: () => globalThis,
      eB: Function.prototype.call.bind(DataView.prototype.getInt32),
      eC: (string, token) => string.split(token),
      eD: () => globalThis.document,
      eE: s => s.trim(),
      eF: x0 => x0.head,
      eG: x0 => x0.fontFallbackBaseUrl,
      eH: (x0,x1) => x0.removeAttribute(x1),
      eI: x0 => x0.naturalHeight,
      eJ: (x0,x1) => { x0.height = x1 },
      eK: x0 => x0.type,
      eL: x0 => x0.gain,
      eM: x0 => x0.facingMode,
      eN: x0 => x0.width,
      eO: x0 => x0.body,
      eP: (x0,x1) => { x0.rate = x1 },
      eQ: x0 => x0.measurementId,
      f: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      fB: o => {
        if (o === null || o === undefined) return 0;
        if (o instanceof Int32Array) return 1;
        return 2;
      },
      fC: o => o instanceof Array,
      fD: (x0,x1,x2) => x0.addEventListener(x1,x2),
      fE: x0 => x0.classList,
      fF: (x0,x1) => x0.removeChild(x1),
      fG: (handle) => clearInterval(handle),
      fH: x0 => x0.isConnected,
      fI: x0 => x0.naturalWidth,
      fJ: (x0,x1) => { x0.width = x1 },
      fK: x0 => x0.response,
      fL: () => new AudioContext(),
      fM: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      fN: x0 => x0.attachStreamToVideo,
      fO: x0 => globalThis.URL.revokeObjectURL(x0),
      fP: (x0,x1) => { x0.voice = x1 },
      fQ: x0 => x0.appId,
      g: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      gB: o => o instanceof Uint16Array,
      gC: (a, i) => a[i],
      gD: x0 => x0.hasFocus(),
      gE: x0 => x0.preventDefault(),
      gF: x0 => x0.firstChild,
      gG: (ms, c) =>
      setInterval(() => dartInstance.exports.$invokeCallback(c), ms),
      gH: x0 => x0.click(),
      gI: x0 => x0.decode(),
      gJ: x0 => x0.style,
      gK: (x0,x1) => { x0.responseType = x1 },
      gL: (x0,x1) => x0.decodeAudioData(x1),
      gM: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      gN: () => new Map(),
      gO: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      gP: x0 => x0.name,
      gQ: x0 => x0.messagingSenderId,
      h: (x0,x1) => ({addView: x0,removeView: x1}),
      hB: Function.prototype.call.bind(DataView.prototype.getUint16),
      hC: a => a.length,
      hD: x0 => x0.relatedTarget,
      hE: x0 => x0.parent,
      hF: x0 => x0.viewConstraints,
      hG: () => Date.now(),
      hH: (x0,x1) => x0.getElementsByClassName(x1),
      hI: (x0,x1) => { x0.decoding = x1 },
      hJ: x0 => x0.firstElementChild,
      hK: x0 => x0.vendor,
      hL: x0 => x0.stop(),
      hM: (x0,x1) => { x0.onpause = x1 },
      hN: (x0,x1,x2) => x0.set(x1,x2),
      hO: (x0,x1,x2,x3) => x0.toBlob(x1,x2,x3),
      hP: (x0,x1) => { x0.lang = x1 },
      hQ: x0 => x0.authDomain,
      i: (l, r) => l === r,
      iB: o => o instanceof Int16Array,
      iC: (x0,x1) => x0.test(x1),
      iD: x0 => x0.shiftKey,
      iE: x0 => x0.timeStamp,
      iF: x0 => x0.hostElement,
      iG: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const setValue = dartInstance.exports.$wasmF32ArraySet;
        for (let i = 0; i < length; i++) {
          setValue(wasmArray, wasmArrayOffset + i, jsArray[jsArrayOffset + i]);
        }
      },
      iH: (x0,x1) => x0.dispatchEvent(x1),
      iI: (x0,x1) => { x0.crossOrigin = x1 },
      iJ: x0 => x0.abort(),
      iK: x0 => x0.navigator,
      iL: (x0,x1) => x0.cancelScheduledValues(x1),
      iM: (x0,x1) => { x0.onplay = x1 },
      iN: (x0,x1) => x0.querySelector(x1),
      iO: x0 => globalThis.URL.createObjectURL(x0),
      iP: x0 => x0.pause(),
      iQ: x0 => x0.projectId,
      j: x0 => x0.random(),
      jB: Function.prototype.call.bind(DataView.prototype.getInt16),
      jC: x0 => x0.userAgent,
      jD: (decoder, codeUnits) => decoder.decode(codeUnits),
      jE: (x0,x1) => x0.hasAttribute(x1),
      jF: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      jG: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const setValue = dartInstance.exports.$wasmF64ArraySet;
        for (let i = 0; i < length; i++) {
          setValue(wasmArray, wasmArrayOffset + i, jsArray[jsArrayOffset + i]);
        }
      },
      jH: (x0,x1) => x0.createEvent(x1),
      jI: (x0,x1) => x0.createObjectURL(x1),
      jJ: () => new AbortController(),
      jK: x0 => new Blob(x0),
      jL: (x0,x1,x2) => x0.setValueAtTime(x1,x2),
      jM: (x0,x1) => { x0.controls = x1 },
      jN: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      jO: x0 => x0.size,
      jP: x0 => x0.cancel(),
      jQ: x0 => x0.name,
      k: o => o,
      kB: o => o instanceof Uint8ClampedArray,
      kC: x0 => x0.navigator,
      kD: () => new TextDecoder("utf-8", {fatal: true}),
      kE: x0 => x0.buttons,
      kF: x0 => ({runApp: x0}),
      kG: (x0,x1,x2,x3) => x0.pushState(x1,x2,x3),
      kH: (x0,x1,x2,x3) => x0.initEvent(x1,x2,x3),
      kI: x0 => x0.URL,
      kJ: (x0,x1,x2,x3,x4,x5) => ({method: x0,headers: x1,body: x2,credentials: x3,redirect: x4,signal: x5}),
      kK: x0 => globalThis.fetch(x0),
      kL: (x0,x1,x2) => x0.linearRampToValueAtTime(x1,x2),
      kM: (x0,x1) => { x0.pointerEvents = x1 },
      kN: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      kO: (x0,x1,x2,x3,x4,x5) => x0.drawImage(x1,x2,x3,x4,x5),
      kP: x0 => x0.resume(),
      kQ: x0 => x0.name,
      l: o => {
        if (o === undefined || o === null) return 0;
        if (typeof o === 'number') return 1;
        return 2;
      },
      lB: o => {
        if (o === null || o === undefined) return 0;
        if (o instanceof Uint8Array) return 1;
        return 2;
      },
      lC: Function.prototype.call.bind(String.prototype.toLowerCase),
      lD: () => new TextDecoder("utf-8", {fatal: false}),
      lE: x0 => x0.ctrlKey,
      lF: Function.prototype.call.bind(DataView.prototype.getBigInt64),
      lG: x0 => x0.history,
      lH: x0 => x0.readText(),
      lI: x0 => new Blob(x0),
      lJ: (x0,x1) => globalThis.fetch(x0,x1),
      lK: x0 => x0.arrayBuffer(),
      lL: x0 => x0.value,
      lM: (x0,x1) => { x0.transformOrigin = x1 },
      lN: (x0,x1) => x0.appendChild(x1),
      lO: (x0,x1) => x0.getContext(x1),
      lP: (x0,x1) => x0.speak(x1),
      lQ: (x0,x1,x2,x3,x4,x5,x6,x7) => ({apiKey: x0,authDomain: x1,databaseURL: x2,projectId: x3,storageBucket: x4,messagingSenderId: x5,measurementId: x6,appId: x7}),
      m: () => globalThis.Math,
      mB: Function.prototype.call.bind(DataView.prototype.setInt32),
      mC: Object.is,
      mD: (a, i, v) => a[i] = v,
      mE: x0 => x0.y,
      mF: Function.prototype.call.bind(DataView.prototype.setBigInt64),
      mG: (x0,x1,x2,x3) => x0.replaceState(x1,x2,x3),
      mH: x0 => x0.clipboard,
      mI: x0 => x0.close(),
      mJ: (x0,x1) => x0.get(x1),
      mK: () => globalThis.navigator.userAgent,
      mL: x0 => x0.currentTime,
      mM: (x0,x1) => { x0.objectFit = x1 },
      mN: (x0,x1) => { x0.onerror = x1 },
      mO: x0 => x0.height,
      mP: (x0,x1) => { x0.text = x1 },
      mQ: (x0,x1) => globalThis.firebase_core.initializeApp(x0,x1),
      n: (x0,x1) => x0.prepend(x1),
      nB: Function.prototype.call.bind(DataView.prototype.setUint32),
      nC: x0 => x0.vendor,
      nD: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const setValue = dartInstance.exports.$wasmI8ArraySet;
        for (let i = 0; i < length; i++) {
          setValue(wasmArray, wasmArrayOffset + i, jsArray[jsArrayOffset + i]);
        }
      },
      nE: x0 => x0.x,
      nF: (o, start, length) => new BigInt64Array(o.buffer, o.byteOffset + start, length),
      nG: o => {
        const proto = Object.getPrototypeOf(o);
        return proto === Object.prototype || proto === null;
      },
      nH: (x0,x1) => x0.writeText(x1),
      nI: (x0,x1) => ({frameIndex: x0,completeFramesOnly: x1}),
      nJ: (wasmFunction,f) => finalizeWrapper(f, function(x0,x1,x2) { return wasmFunction(f,arguments.length,x0,x1,x2) }),
      nK: x0 => globalThis.fetch(x0),
      nL: (x0,x1) => x0.getItem(x1),
      nM: x0 => x0.getSupportedConstraints(),
      nN: (x0,x1) => x0.removeChild(x1),
      nO: x0 => x0.width,
      nP: () => new SpeechSynthesisUtterance(),
      nQ: x0 => globalThis.firebase_core.initializeApp(x0),
      o: (x0,x1,x2,x3) => x0.addEventListener(x1,x2,x3),
      oB: Function.prototype.call.bind(DataView.prototype.setInt16),
      oC: (x0,x1) => x0.createTextNode(x1),
      oD: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const setValue = dartInstance.exports.$wasmI16ArraySet;
        for (let i = 0; i < length; i++) {
          setValue(wasmArray, wasmArrayOffset + i, jsArray[jsArrayOffset + i]);
        }
      },
      oE: x0 => x0.scrollTop,
      oF: () => typeof dartUseDateNowForTicks !== "undefined",
      oG: o => Object.keys(o),
      oH: x0 => x0.unlock(),
      oI: (x0,x1) => x0.decode(x1),
      oJ: (x0,x1) => x0.forEach(x1),
      oK: x0 => x0.text(),
      oL: x0 => x0.localStorage,
      oM: x0 => ({ideal: x0}),
      oN: (x0,x1) => { x0.onload = x1 },
      oO: x0 => x0.remove(),
      oP: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      oQ: x0 => x0.storageBucket,
      p: b => !!b,
      pB: Function.prototype.call.bind(DataView.prototype.setUint16),
      pC: (x0,x1) => { x0.id = x1 },
      pD: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const setValue = dartInstance.exports.$wasmI32ArraySet;
        for (let i = 0; i < length; i++) {
          setValue(wasmArray, wasmArrayOffset + i, jsArray[jsArrayOffset + i]);
        }
      },
      pE: x0 => x0.offsetTop,
      pF: () => Date.now(),
      pG: x0 => x0.state,
      pH: (x0,x1) => x0.lock(x1),
      pI: x0 => x0.displayHeight,
      pJ: x0 => x0.name,
      pK: x0 => x0.ok,
      pL: (x0,x1,x2,x3) => x0.replaceState(x1,x2,x3),
      pM: (x0,x1,x2) => ({width: x0,height: x1,deviceId: x2}),
      pN: (x0,x1) => { x0.lang = x1 },
      pO: (x0,x1) => { x0.src = x1 },
      pP: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      pQ: x0 => x0.databaseURL,
      q: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      qB: Function.prototype.call.bind(DataView.prototype.setUint8),
      qC: (x0,x1) => { x0.nonce = x1 },
      qD: x0 => x0.visibilityState,
      qE: x0 => x0.scrollLeft,
      qF: () => 1000 * performance.now(),
      qG: x0 => x0.state,
      qH: x0 => x0.orientation,
      qI: x0 => x0.displayWidth,
      qJ: x0 => x0.statusText,
      qK: x0 => globalThis.matchMedia(x0),
      qL: x0 => x0.history,
      qM: x0 => ({video: x0}),
      qN: (x0,x1) => { x0.defer = x1 },
      qO: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      qP: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      qQ: x0 => x0.apiKey,
      r: (x0,x1) => x0.focus(x1),
      rB: Function.prototype.call.bind(DataView.prototype.setInt8),
      rC: x0 => x0.nonce,
      rD: (x0,x1,x2) => x0.removeEventListener(x1,x2),
      rE: x0 => x0.offsetLeft,
      rF: (x0,x1) => x0.requestAnimationFrame(x1),
      rG: (x0,x1) => x0.go(x1),
      rH: (x0,x1) => x0.querySelector(x1),
      rI: x0 => x0.duration,
      rJ: x0 => x0.url,
      rK: () => globalThis.navigator.standalone,
      rL: x0 => x0.href,
      rM: (x0,x1) => ({width: x0,height: x1}),
      rN: (x0,x1) => { x0.id = x1 },
      rO: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      rP: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      rQ: x0 => x0.options,
      s: () => ({}),
      sB: Function.prototype.call.bind(DataView.prototype.getInt8),
      sC: () => globalThis.window.flutterConfiguration,
      sD: x0 => x0.disconnect(),
      sE: x0 => x0.offsetParent,
      sF: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      sG: x0 => x0.hash,
      sH: (x0,x1) => { x0.title = x1 },
      sI: x0 => x0.image,
      sJ: x0 => x0.status,
      sK: x0 => x0.matches,
      sL: x0 => x0.location,
      sM: (x0,x1,x2) => ({width: x0,height: x1,facingMode: x2}),
      sN: x0 => x0.videoHeight,
      sO: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      sP: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      sQ: () => globalThis.firebase_core.SDK_VERSION,
      t: (o, p, v) => o[p] = v,
      tB: o => {
        if (o === null || o === undefined) return 0;
        if (o instanceof Int8Array) return 1;
        return 2;
      },
      tC: (x0,x1) => x0.attachShadow(x1),
      tD: x0 => new Intl.Locale(x0),
      tE: (o, p, r) => o.replace(p, () => r),
      tF: x0 => x0.now(),
      tG: x0 => x0.location,
      tH: (x0,x1) => x0.vibrate(x1),
      tI: (x0,x1,x2,x3,x4) => ({type: x0,data: x1,premultiplyAlpha: x2,colorSpaceConversion: x3,preferAnimation: x4}),
      tJ: x0 => x0.getReader(),
      tK: (x0,x1) => x0.createElement(x1),
      tL: (x0,x1) => x0.removeItem(x1),
      tM: (x0,x1) => x0.getUserMedia(x1),
      tN: x0 => x0.videoWidth,
      tO: (x0,x1) => { x0.oncancel = x1 },
      tP: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      tQ: (wasmFunction,f) => finalizeWrapper(f, function(x0,x1) { return wasmFunction(f,arguments.length,x0,x1) }),
      u: () => [],
      uB: (o, start, length) => new Float64Array(o.buffer, o.byteOffset + start, length),
      uC: (x0,x1) => x0.createElement(x1),
      uD: x0 => x0.region,
      uE: (o, p, r) => o.replaceAll(p, () => r),
      uF: x0 => x0.performance,
      uG: x0 => x0.search,
      uH: x0 => x0.content,
      uI: x0 => new window.ImageDecoder(x0),
      uJ: x0 => x0.read(),
      uK: (x0,x1) => x0.append(x1),
      uL: (x0,x1,x2) => x0.setItem(x1,x2),
      uM: x0 => x0.deviceId,
      uN: x0 => x0.stream,
      uO: (x0,x1) => { x0.onchange = x1 },
      uP: (x0,x1) => { x0.onboundary = x1 },
      uQ: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      v: (a, i) => a.push(i),
      vB: (o, start, length) => new Float32Array(o.buffer, o.byteOffset + start, length),
      vC: x0 => x0.scale,
      vD: x0 => x0.script,
      vE: x0 => x0.deltaMode,
      vF: x0 => new Uint8Array(x0),
      vG: x0 => x0.pathname,
      vH: x0 => x0.document,
      vI: x0 => x0.name,
      vJ: x0 => x0.value,
      vK: (x0,x1,x2) => x0.insertRule(x1,x2),
      vL: x0 => new BroadcastChannel(x0),
      vM: x0 => x0.getCapabilities(),
      vN: x0 => x0.play(),
      vO: x0 => x0.type,
      vP: (x0,x1) => { x0.onerror = x1 },
      vQ: (x0,x1) => ({createScript: x0,createScriptURL: x1}),
      w: x0 => new Int8Array(x0),
      wB: (o, start, length) => new Uint32Array(o.buffer, o.byteOffset + start, length),
      wC: x0 => x0.visualViewport,
      wD: x0 => x0.language,
      wE: x0 => x0.deltaY,
      wF: (x0,x1,x2) => x0.slice(x1,x2),
      wG: x0 => x0.parentElement,
      wH: (x0,x1,x2) => x0.insertBefore(x1,x2),
      wI: x0 => x0.repetitionCount,
      wJ: x0 => x0.done,
      wK: (x0,x1) => x0.add(x1),
      wL: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      wM: () => ({}),
      wN: x0 => x0.paused,
      wO: x0 => x0.lastModified,
      wP: (x0,x1) => { x0.onresume = x1 },
      wQ: (x0,x1) => x0.createScriptURL(x1),
      x: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const getValue = dartInstance.exports.$wasmI8ArrayGet;
        for (let i = 0; i < length; i++) {
          jsArray[jsArrayOffset + i] = getValue(wasmArray, wasmArrayOffset + i);
        }
      },
      xB: (o, start, length) => new Int32Array(o.buffer, o.byteOffset + start, length),
      xC: x0 => x0.devicePixelRatio,
      xD: x0 => x0.languages,
      xE: x0 => x0.deltaX,
      xF: (x0,x1) => x0.decode(x1),
      xG: (x0,x1) => x0.querySelectorAll(x1),
      xH: x0 => x0.id,
      xI: x0 => x0.frameCount,
      xJ: x0 => x0.cancel(),
      xK: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      xL: x0 => x0.close(),
      xM: (x0,x1) => x0.applyConstraints(x1),
      xN: (x0,x1) => { x0.srcObject = x1 },
      xO: x0 => x0.name,
      xP: (x0,x1) => { x0.onpause = x1 },
      xQ: (x0,x1,x2) => x0.createScript(x1,x2),
      y: x0 => new Uint8Array(x0),
      yB: (o, start, length) => new Uint16Array(o.buffer, o.byteOffset + start, length),
      yC: x0 => x0.height,
      yD: (x0,x1) => x0.observe(x1),
      yE: x0 => x0.wheelDeltaY,
      yF: (x0,x1) => x0.adoptText(x1),
      yG: (x0,x1) => x0.removeProperty(x1),
      yH: x0 => x0.offsetHeight,
      yI: x0 => x0.selectedTrack,
      yJ: x0 => x0.body,
      yK: (x0,x1,x2) => x0.addEventListener(x1,x2),
      yL: (x0,x1) => x0.postMessage(x1),
      yM: (x0,x1) => { x0.whiteBalanceMode = x1 },
      yN: (x0,x1,x2,x3) => x0.drawImage(x1,x2,x3),
      yO: (x0,x1) => x0.item(x1),
      yP: (x0,x1) => { x0.onend = x1 },
      yQ: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      z: x0 => new Uint8ClampedArray(x0),
      zB: (o, start, length) => new Int16Array(o.buffer, o.byteOffset + start, length),
      zC: x0 => x0.width,
      zD: (wasmFunction,f) => finalizeWrapper(f, function(x0,x1) { return wasmFunction(f,arguments.length,x0,x1) }),
      zE: x0 => x0.wheelDeltaX,
      zF: x0 => x0.first(),
      zG: (x0,x1) => x0.add(x1),
      zH: x0 => x0.offsetWidth,
      zI: x0 => x0.completed,
      zJ: x0 => x0.headers,
      zK: x0 => x0.preventDefault(),
      zL: (x0,x1) => { x0.onmessage = x1 },
      zM: x0 => x0.whiteBalanceMode,
      zN: (x0,x1,x2,x3,x4) => x0.getImageData(x1,x2,x3,x4),
      zO: x0 => x0.length,
      zP: (x0,x1) => { x0.onstart = x1 },
      zQ: (o, p) => delete o[p],

    };

    const baseImports = {
      _: dart2wasm,
      Math: Math,
      Date: Date,
      Object: Object,
      Array: Array,
      Reflect: Reflect,
      WebAssembly: {
        JSTag: WebAssembly.JSTag,
      },
      s: [
        "([ \r\n\t]+)|([!-\\[\\]-‧‪-퟿豈-￿][̀-ͯ]*|[\ud800-\udbff][\udc00-\udfff][̀-ͯ]*|\\\\verb\\*([^]).*?\\3|\\\\verb([^*a-zA-Z]).*?\\4|\\\\operatorname\\*|\\\\[a-zA-Z@]+[ \r\n\t]*|\\\\[^\ud800-\udfff])",
      ],
      "": new Proxy({}, { get(_, prop) { return prop; } }),

    };

    const jsStringPolyfill = {
      "charCodeAt": (s, i) => s.charCodeAt(i),
      "compare": (s1, s2) => {
        if (s1 < s2) return -1;
        if (s1 > s2) return 1;
        return 0;
      },
      "concat": (s1, s2) => s1 + s2,
      "equals": (s1, s2) => s1 === s2,
      "fromCharCode": (i) => String.fromCharCode(i),
      "length": (s) => s.length,
      "substring": (s, a, b) => s.substring(a, b),
      "fromCharCodeArray": (a, start, end) => {
        if (end <= start) return '';

        const read = dartInstance.exports.$wasmI16ArrayGet;
        let result = '';
        let index = start;
        const chunkLength = Math.min(end - index, 500);
        let array = new Array(chunkLength);
        while (index < end) {
          const newChunkLength = Math.min(end - index, 500);
          for (let i = 0; i < newChunkLength; i++) {
            array[i] = read(a, index++);
          }
          if (newChunkLength < chunkLength) {
            array = array.slice(0, newChunkLength);
          }
          result += String.fromCharCode(...array);
        }
        return result;
      },
      "intoCharCodeArray": (s, a, start) => {
        if (s === '') return 0;

        const write = dartInstance.exports.$wasmI16ArraySet;
        for (var i = 0; i < s.length; ++i) {
          write(a, start++, s.charCodeAt(i));
        }
        return s.length;
      },
      "test": (s) => typeof s == "string",
    };


    

    dartInstance = await WebAssembly.instantiate(this.module, {
      ...baseImports,
      ...additionalImports,
      
      "wasm:js-string": jsStringPolyfill,
    });

    return new InstantiatedApp(this, dartInstance);
  }
}

class InstantiatedApp {
  constructor(compiledApp, instantiatedModule) {
    this.compiledApp = compiledApp;
    this.instantiatedModule = instantiatedModule;
  }

  // Call the main function with the given arguments.
  invokeMain(...args) {
    this.instantiatedModule.exports.$invokeMain(args);
  }
}
