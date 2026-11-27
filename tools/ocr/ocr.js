// OCR images with macOS Vision via JXA.
// Usage: osascript -l JavaScript ocr.js <out.json> <img1.jpg> [img2.jpg ...]
// Output: [{file, lines:[{text,conf,x,y,w,h}]}] with normalized coords (origin top-left).
ObjC.import('Foundation');
ObjC.import('Vision');

function run(argv) {
  if (argv.length < 2) throw new Error('usage: ocr.js out.json img...');
  var outPath = argv[0];
  var files = argv.slice(1);
  var result = [];

  for (var i = 0; i < files.length; i++) {
    var path = files[i];
    var url = $.NSURL.fileURLWithPath(path);
    var request = $.VNRecognizeTextRequest.alloc.init;
    request.recognitionLevel = 0; // accurate
    request.usesLanguageCorrection = false;
    request.recognitionLanguages = ['zh-Hans', 'en-US'];
    try { request.revision = 3; } catch (e) {}
    var handler = $.VNImageRequestHandler.alloc.initWithURLOptions(url, $());
    var err = $();
    handler.performRequestsError($([request]), err);

    var lines = [];
    var obs = request.results;
    var n = obs.count;
    for (var j = 0; j < n; j++) {
      var o = obs.objectAtIndex(j);
      var cands = o.topCandidates(1);
      if (cands.count === 0) continue;
      var cand = cands.objectAtIndex(0);
      var bb = o.boundingBox;
      lines.push({
        text: ObjC.unwrap(cand.string),
        conf: cand.confidence,
        x: bb.origin.x,
        y: 1 - bb.origin.y - bb.size.height,
        w: bb.size.width,
        h: bb.size.height
      });
    }
    lines.sort(function (a, b) {
      if (Math.abs(a.y - b.y) < 0.008) return a.x - b.x;
      return a.y - b.y;
    });
    result.push({ file: path, lines: lines });
  }

  var json = JSON.stringify(result, null, 1);
  var ns = $(json);
  var ok = ns.writeToFileAtomicallyEncodingError(outPath, true, $.NSUTF8StringEncoding, $());
  return 'ok:' + result.length + ':' + ok;
}