// Kheluma share card flow — Wave 18 Task 153 + Wave 19 Task 158.
// Editor mein share karte waqt game ke naam se card image apne aap
// banti hai: drawing src/thumbnail.js (Wave 13 Task 129 + QR Task 133)
// ki hi hai — yahan duplicate canvas code nahi hai. Ye module sirf
// card ko taiyaar karke dene, PNG file banane, native share sheet se
// tasveer bhejne aur na ho to download karwane ka kaam karta hai.
// Task 158: phone par native share + download dono fail ho jaayein
// to game link clipboard par copy hota hai, aur clipboard bhi fail
// ho to caller haath se copy karne wala dabba dikhata hai (manual).
// Schema/export par koi asar nahi: card sirf tasveer hai, game JSON
// mein kuch nahi judta aur export runtime mein ye module nahi jaata.
// Vanilla JS, no dependencies, browser + Node compatible (test ke
// liye navigator / File / download injectable hain).
import { thumbnailCard } from './thumbnail.js';

/** Confirm messages per language, keyed by shareCardFlow() method. */
export const SHARE_CARD_MESSAGES = Object.freeze({
  hi: Object.freeze({
    native: '✅ शेयर कार्ड भेज दिया — दोस्त को तस्वीर मिल जाएगी!',
    download: '🖼 शेयर कार्ड उतर गया — लिंक के साथ भेजो!',
    cancelled: 'कार्ड भेजना रद्द कर दिया — कोई बात नहीं, कार्ड नीचे है।',
    copy: '📋 कार्ड तस्वीर नहीं भेज पाए, पर गेम का लिंक कॉपी हो गया — दोस्त को लिंक भेजो!',
    manual: '📋 कार्ड तस्वीर और लिंक कॉपी नहीं हो पाए — नीचे वाले डिब्बे पर टैप करके पूरा लिंक चुनो, कॉपी करो और दोस्त को भेजो।',
    manualNoLink: '📋 कार्ड तस्वीर नहीं भेज पाए — नीचे वाले बटन से उतारकर भेजो।',
  }),
  en: Object.freeze({
    native: '✅ Share card sent — your friend will get the picture!',
    download: '🖼 Share card downloaded — send it with your link!',
    cancelled: 'Card sending cancelled — no problem, the card is below.',
    copy: '📋 Could not send the card picture, but the game link is copied — send the link to your friend!',
    manual: '📋 Could not copy the card or the link — tap the box below to select the whole link, copy it, and send it to your friend.',
    manualNoLink: '📋 Could not send the card picture — download it with the button below and send it.',
  }),
  hinglish: Object.freeze({
    native: '✅ Share card bhej diya — dost ko tasveer mil jayegi!',
    download: '🖼 Share card utar gaya — link ke saath bhejo!',
    cancelled: 'Card bhejna radd kar diya — koi baat nahi, card neeche hai.',
    copy: '📋 Card tasveer nahi bhej paye, par game ka link copy ho gaya — dost ko link bhejo!',
    manual: '📋 Card aur link copy nahi ho paye — neeche wale dabbe par tap karke poora link chuno, copy karo aur dost ko bhejo.',
    manualNoLink: '📋 Card tasveer nahi bhej paye — neeche wale button se utaarkar bhejo.',
  }),
});

function cardLang(lang) {
  return lang === 'en' || lang === 'hinglish' ? lang : 'hi';
}

/**
 * Game se share card taiyaar karo (thumbnail.js reuse).
 * opts: { shareUrl, size = 'share', title, createCanvas }.
 * Returns { ok, dataUrl, filename, name, theme, linkText, qr } —
 * ok tabhi jab PNG dataUrl bana; canvas na mile to ok:false aur
 * qr.reason 'no-canvas', kabhi throw nahi.
 */
export function buildShareCard(game, opts = {}) {
  const card = thumbnailCard(game, { size: 'share', ...opts });
  return { ok: typeof card.dataUrl === 'string' && card.dataUrl.length > 0, ...card };
}

const MAX_CARD_DATA_URL_CHARS = 8 * 1024 * 1024;

/**
 * PNG dataUrl ko bytes mein badlo (File banane ke liye). Galat
 * prefix, kharab base64 ya vishaal input par null — kabhi throw nahi.
 */
export function dataUrlToBytes(dataUrl) {
  try {
    if (typeof dataUrl !== 'string' || dataUrl.length > MAX_CARD_DATA_URL_CHARS) return null;
    const prefix = 'data:image/png;base64,';
    if (!dataUrl.startsWith(prefix)) return null;
    const b64 = dataUrl.slice(prefix.length);
    if (!b64 || !/^[A-Za-z0-9+/]+={0,2}$/.test(b64)) return null;
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  } catch {
    return null;
  }
}

/**
 * Card se PNG File banao (navigator.share ke liye). File constructor
 * injectable hai test ke liye; na mile / card kharab ho to null.
 */
export function shareCardFile(card, { FileCtor } = {}) {
  try {
    const Ctor = typeof FileCtor === 'function' ? FileCtor : globalThis.File;
    if (typeof Ctor !== 'function' || !card) return null;
    const bytes = dataUrlToBytes(card.dataUrl);
    if (!bytes) return null;
    const filename =
      typeof card.filename === 'string' && /^[\w.-]+\.png$/.test(card.filename)
        ? card.filename
        : 'kheluma-game-share.png';
    return new Ctor([bytes], filename, { type: 'image/png' });
  } catch {
    return null;
  }
}

/**
 * Card tasveer download karwao (anchor click). doc injectable hai.
 * Returns true/false, kabhi throw nahi.
 */
export function downloadShareCard(doc, card) {
  try {
    if (!doc || typeof doc.createElement !== 'function' || !card?.dataUrl) return false;
    const a = doc.createElement('a');
    a.href = card.dataUrl;
    a.download = card.filename || 'kheluma-game-share.png';
    doc.body?.appendChild?.(a);
    a.click();
    a.remove?.();
    return true;
  } catch {
    return false;
  }
}

/**
 * Card tasveer sabse aasan tareeke se bhejo:
 *   1) navigator.share({ files }) — phone ki share sheet (WhatsApp…)
 *   2) download callback — tasveer utar jaaye, haath se bhejo
 *   3) copy-link (Task 158) — dono fail ho to game link clipboard par
 *   4) manual — clipboard bhi fail ho to caller haath se copy karne
 *      wala dabba dikhaye (result.manualCopy true, result.url link)
 * User sheet band kar de (AbortError) to 'cancelled', chupchaap
 * download/copy nahi hota. Kabhi throw nahi; { method, message,
 * url, manualCopy } milta hai, message chuni bhasha mein (hi
 * default). Card hi na bane tab bhi link copy/manual tak jaata hai
 * — dost ko kam se kam khelne ka link to mile.
 *
 * clipboard injectable hai test ke liye: function(url) ya
 * { writeText(url) }; na diya ho to navigator.clipboard use hota
 * hai. Link text ke saath jaata hai (files ke saath url alag se
 * dene par kuch apps poora share rok dete hain), isliye dost ko
 * tasveer aur khelne ka link dono milte hain. Click handler se
 * seedha bulao taaki browser user gesture maane.
 */
export async function shareCardFlow(input = {}) {
  const opts = input && typeof input === 'object' ? input : {};
  const messages = SHARE_CARD_MESSAGES[cardLang(opts.lang)];
  const url = typeof opts.url === 'string' ? opts.url.trim() : '';
  const done = (method) => ({
    method,
    message: method === 'manual' && !url ? messages.manualNoLink : messages[method],
    url,
    manualCopy: method === 'manual' && url.length > 0,
  });
  try {
    const card = opts.card;
    const nav = opts.navigator !== undefined ? opts.navigator : globalThis.navigator;
    const title = typeof opts.title === 'string' && opts.title ? opts.title : card?.name || '';
    const textParts = [
      typeof opts.text === 'string' ? opts.text : '',
      url,
    ].filter(Boolean);

    if (card?.dataUrl && nav && typeof nav.share === 'function') {
      const file = shareCardFile(card, { FileCtor: opts.FileCtor });
      if (file) {
        const payload = { files: [file], title, text: textParts.join('\n') };
        let canShare = typeof nav.canShare !== 'function';
        if (!canShare) {
          try {
            canShare = nav.canShare(payload) === true;
          } catch {
            canShare = false;
          }
        }
        if (canShare) {
          try {
            await nav.share(payload);
            return done('native');
          } catch (error) {
            if (error && error.name === 'AbortError') return done('cancelled');
            // Baaki fail (permission/gesture) -> download try karo.
          }
        }
      }
    }

    if (card?.dataUrl && typeof opts.download === 'function') {
      try {
        if ((await opts.download(card)) !== false) return done('download');
      } catch {
        // Download fail = copy-link try karo, kabhi throw nahi.
      }
    }

    // Task 158: native + download fail — game link copy kar do,
    // taaki phone par user khaali haath na rahe.
    if (url) {
      const clipboard = opts.clipboard !== undefined ? opts.clipboard : nav?.clipboard;
      try {
        if (typeof clipboard === 'function') {
          await clipboard(url);
          return done('copy');
        }
        if (clipboard && typeof clipboard.writeText === 'function') {
          await clipboard.writeText(url);
          return done('copy');
        }
      } catch {
        // Clipboard fail (permission/in-app browser) = manual dabba.
      }
    }
    return done('manual');
  } catch {
    return done('manual');
  }
}
