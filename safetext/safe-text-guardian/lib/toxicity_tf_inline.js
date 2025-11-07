// Runs entirely in the content script context.
// Requires: tf.min.js and toxicity.min.js already loaded.

(function () {
  // TF.js and model are provided via globals: `tf` and `toxicity`
  // We'll lazy-load the model on first use.
  let modelPromise = null;

  // Lower threshold => more sensitive. Tune between 0.2 - 0.7 per your needs.
  const LOAD_THRESHOLD = 0.3; 
  const RETURN_THRESHOLD = 0.2; // Lowered from 0.25 for better detection

  // Labels we care about (TF model includes these)
  const LABELS = [
    'toxicity',
    'severe_toxicity',
    'insult',
    'identity_attack',
    'threat',
    'obscene',
    'sexual_explicit'
  ];

  async function getModel() {
    if (!modelPromise) {
      // toxicity.load(threshold, labels?) returns a model with .classify(texts)
      modelPromise = self.toxicity.load(LOAD_THRESHOLD, LABELS);
    }
    return modelPromise;
  }

  function probFor(label, preds) {
    // preds: array of { label, results: [{ probabilities: Float32Array [pFalse, pTrue], match: boolean|null }] }
    const p = preds.find(p => p.label === label);
    if (!p || !p.results || !p.results[0] || !p.results[0].probabilities) return 0;
    const probs = p.results[0].probabilities;
    return Number(probs[1] || 0); // probability of "true"
  }

  function mapToBuckets(preds) {
    const tox  = Math.max(probFor('toxicity', preds), probFor('severe_toxicity', preds));
    const ins  = probFor('insult', preds);
    const hate = probFor('identity_attack', preds);
    const thr  = probFor('threat', preds);
    const obs  = Math.max(probFor('obscene', preds), probFor('sexual_explicit', preds));

    const buckets = [
      { category: 'Toxicity',           score: tox },
      { category: 'Harassment/Insult',  score: ins },
      { category: 'Hate/Identity',      score: hate },
      { category: 'Threat/Violence',    score: thr },
      { category: 'Profanity/Obscene',  score: obs }
    ].sort((a,b) => b.score - a.score);

    const best = buckets[0];
    return (best.score >= RETURN_THRESHOLD) ? best : null;
  }

  // Public API for your content.js
  window.STG_classify = async function (text) {
    try {
      if (!text || typeof text !== 'string') {
        console.log('[toxicity_tf_inline] Invalid text input');
        return null;
      }
      console.log('[toxicity_tf_inline] Loading model and classifying:', text.substring(0, 50) + '...');
      const model = await getModel();
      console.log('[toxicity_tf_inline] Model loaded, classifying...');
      const preds = await model.classify([text]); // array per label
      console.log('[toxicity_tf_inline] Raw predictions:', preds);
      const result = mapToBuckets(preds);
      console.log('[toxicity_tf_inline] Mapped result:', result);
      return result;
    } catch (e) {
      // Fail soft — return null so the scan keeps going
      console.error('[toxicity_tf_inline] Classification error:', e);
      return null;
    }
  };
  
  console.log('[toxicity_tf_inline] STG_classify function registered');
})();
