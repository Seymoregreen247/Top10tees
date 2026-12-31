const crypto = require('node:crypto');
const USERNAME = 'SGExclusiveDropsBot';
const PATH = '/.netlify/functions/sg-exclusive-drops';
const CHANNEL = 'https://t.me/SGExclusiveDrops';
const STOREFRONT = 'https://sgexclusive-drops.netlify.app/';

function config(env = process.env) {
  const token = (env.SG_DROPS_BOT_TOKEN || '').trim();
  const secret = (env.SG_DROPS_WEBHOOK_SECRET || '').trim();
  let site = '';
  try {
    const u = new URL(env.URL || '');
    if (u.protocol === 'https:' && !u.username && !u.password) site = u.origin;
  } catch {}
  const errors = [];
  if (!/^\d+:[A-Za-z0-9_-]{20,}$/.test(token)) errors.push('SG_DROPS_BOT_TOKEN');
  if (!/^[A-Za-z0-9_-]{32,128}$/.test(secret)) errors.push('SG_DROPS_WEBHOOK_SECRET');
  if (!site) errors.push('Netlify production URL');
  return {token, secret, site, errors};
}
function equal(a,b) {
  const x = Buffer.from(String(a || '')), y = Buffer.from(String(b || ''));
  return x.length === y.length && crypto.timingSafeEqual(x,y);
}
const response = (statusCode, body, type = 'text/plain; charset=utf-8') => ({
  statusCode, body, headers: {'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'"}
});
const html = (message, form = false) => '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SG Exclusive Drops • Bot setup</title><style>body{background:#111;color:#fff;font:17px system-ui;max-width:32rem;margin:12vh auto;padding:24px}h1{color:#d6ad57}label,input,button{display:block;width:100%;box-sizing:border-box;margin:12px 0}input,button{font:inherit;padding:14px;border-radius:8px}button{background:#d6ad57;color:#111;border:0;font-weight:bold}p{line-height:1.6}</style><h1>SG Exclusive Drops</h1><p>'+message+'</p>'+(form?'<form method="post"><label for="secret">Webhook secret</label><input id="secret" name="secret" type="password" autocomplete="off" required minlength="32" maxlength="128"><button>Activate SG bot</button></form><p>Use the secret stored in the SG Exclusive Drops Netlify project. Do not enter your BotFather token here.</p>':'')+'</html>';
async function telegram(cfg, method, data) {
  let result;
  try {
    const res = await fetch('https://api.telegram.org/bot'+cfg.token+'/'+method, {
      method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(8000)
    });
    result = await res.json();
    if (!res.ok || !result.ok) throw Error();
  } catch { throw new Error('Telegram request failed: '+method); }
  return result.result;
}
const menu = "Welcome to SG Exclusive Drops! 🖤\nA Seymore Green business, independent since 2005. Shop existing drop artwork on a T-shirt ($60), crewneck ($85), hoodie ($110), or Flexfit fitted hat ($45). Completely custom T-shirts start at $75 and custom hoodies start at $125. Want to stand out? Let’s make something one of a kind.\n\nChoose a number or type a question:\n1 • Shop / latest drops\n2 • Exclusive designs, starting prices & custom request form\n3 • Sizes, colors & garment options\n4 • Payment and shipping\n5 • Custom order / order support\n\nPayment is required before production. We ship nationwide in the U.S.\n\nContact: @SGExclusiveDrops on Telegram or totalaccess@gmail.com.\n\nShop: https://sgexclusive-drops.netlify.app/";
const handoff = 'Open the SG Exclusive Drops channel and use its message bubble to contact the team privately. If the message option is unavailable, email totalaccess@gmail.com. Never send card details, passwords or verification codes in chat.';
const price = "Exclusive custom T-shirts start at $75 and custom hoodies start at $125. These are starting prices, not final prices or maximums. Your artwork, garment, sizes, quantity, decoration and complexity determine your final quote.";
const brief = "Want something that stands out? Request any size or color, a specific theme (for example, a three-stripe-inspired look), or a completely original one-of-a-kind design. We’ll confirm garment availability and what can be made before quoting.\n\nCopy this form and complete it in one message:\n\nSG EXCLUSIVE CUSTOM REQUEST\n• Garment (T-shirt / hoodie / fitted hat / other):\n• Size(s):\n• Garment color(s):\n• Quantity:\n• Design idea / wording:\n• Theme / style / desired look:\n• Colors for the artwork:\n• Print placement (front, back, sleeve):\n• Design reference or photo (if any):\n• Needed by:\n• Shipping ZIP code:\n\nSend your completed form to the Seymore Green team privately using the channel’s message bubble. We will review your details, confirm pricing and availability, and provide a quote and payment link before production. The FAQ bot does not submit or store your order.";
const custom = price+'\n\n'+brief+'\n\n'+handoff;
const payment = 'Payment is required before production. For catalog items, use the official SG Exclusive Drops checkout and its displayed total. For custom work, the team will confirm your quote and send an official payment link. Never send card numbers, banking details, passwords or codes in Telegram.\n\nAll orders are shipped nationwide in the U.S.; there is no pickup location. Shipping costs and estimated timing are confirmed at checkout or with your custom quote.';
const catalog = 'Choose the logo first, then select a T-shirt ($60), crewneck ($85), hoodie ($110), or Flexfit fitted hat ($45). Choose color and size and see a garment preview; larger apparel sizes or extras may cost more. Browse the SG Exclusive Drops catalog for the latest artwork and current availability. Exclusive previews may need a design reference or access code provided by the team. If a drop is locked, sold out or no longer visible, contact the team with the reference; we cannot guarantee availability or provide access codes automatically.';
function replyFor(value) {
  const s = String(value || '').trim().toLowerCase();
  if (!s || /^\/(start|help|menu)(?:@\w+)?(?:\s|$)/.test(s) || /^(hi|hey|hello|menu|help|good morning|good evening)[!. ]*$/.test(s)) return menu;
  if (s === '5' || /order status|track|where.*order|refund|return|exchange|cancel|damaged|wrong size|human|support|contact|speak|talk to|problem|complaint|received|missing|lost/.test(s)) return 'For order status, changes or a problem, the team needs your order reference. Do not send payment information.\n\n'+handoff+'\n\nFor a new custom order:\n'+custom;
  if (s === '2' || /^\/(custom|quote)(?:@\w+)?(?:\s|$)/.test(s) || /custom|personaliz|personalise|unique|special|one.of.a.kind|exclusive (design|shirt|hoodie|request|price)|design.*own|my (logo|photo|design)|quote|bulk|wholesale|minimum|theme|three.stripe|stand out/.test(s)) return custom;
  if (s === '4' || /pay|ship|deliver|pick.?up|address|turnaround|how long|arrival|deadline|rush|international|nationwide|credit card|cash|paypal/.test(s)) return payment;
  if (s === '3' || /size|color|colour|hoodie|crewneck|crew neck|hat|cap|garment|fabric|material|fit|shirt type|wash/.test(s)) return "Catalog styles: T-shirt $60, crewneck $85, hoodie $110, and Flexfit fitted hat $45 (S/M or L/XL). Choose a design, garment, color and size. For special custom requests, contact the team. We’ll confirm availability and final pricing before accepting your order. Exclusive custom T-shirts start at $75 and custom hoodies start at $125. These are starting prices, not final prices or maximums. Your artwork, garment, sizes, quantity, decoration and complexity determine your final quote.\n\nFor ready-to-buy designs, check SG Exclusive Drops for available options and displayed prices.\n\n"+handoff;
  if (s === '1' || /catalog|shop|drop|available|stock|sold|unlock|access|code|link|buy|order|facebook|preview|watermark|shirt|tee|price|cost|how much/.test(s)) return catalog+'\n\n'+price;
  if (/years|business|about|legit|who are|trust/.test(s)) return 'SG Exclusive Drops is a Seymore Green project. Independent business since 2005. We offer limited apparel drops and custom work, with nationwide shipping and payment before production.';
  if (/^thanks|^thank you/.test(s)) return 'You’re welcome! Type /menu anytime to keep browsing.';
  return 'I can help with prices, shopping, product options, payment, shipping and custom orders. I do not have live order status or answers to every special request.\n\n'+handoff+'\n\n'+menu;
}
function keyboard(cfg) {
  return {inline_keyboard:[
    [{text:'🗝️ Enter SG Exclusive Drops',url:STOREFRONT+'?invite=GOLDKEY'}],
    [{text:'💬 SG Exclusive Drops channel',url:CHANNEL}]
  ]};
}
exports.handler = async (event) => {
  const cfg = config();
  if (event.httpMethod === 'GET') {
    if (cfg.errors.length) return response(503,html('Setup incomplete. Check: '+cfg.errors.join(', ')+'. Redeploy after changing Netlify variables.'),'text/html; charset=utf-8');
    return response(200,html('Secure activation is ready. This page does not confirm the webhook is active yet.',true),'text/html; charset=utf-8');
  }
  if (event.httpMethod !== 'POST') return response(405,'Method not allowed.');
  if (cfg.errors.length) return response(503,'SG bot setup incomplete.');
  if (event.isBase64Encoded || typeof event.body !== 'string' || Buffer.byteLength(event.body)>65536) return response(400,'Invalid request.');
  const headers = Object.fromEntries(Object.entries(event.headers || {}).map(([k,v])=>[k.toLowerCase(),v]));
  if ((headers['content-type'] || '').includes('application/x-www-form-urlencoded')) {
    const secret = new URLSearchParams(event.body).get('secret');
    if (!equal(secret,cfg.secret)) return response(403,html('Incorrect server secret. Verify the SG-specific variable and redeploy.'),'text/html; charset=utf-8');
    try {
      const bot = await telegram(cfg,'getMe',{});
      if (String(bot.username || '').toLowerCase() !== USERNAME.toLowerCase()) return response(409,html('Wrong bot token. Use the token for @SGExclusiveDropsBot only; no webhook was changed.'),'text/html; charset=utf-8');
      const webhookUrl = new URL(PATH,STOREFRONT).href;
      await telegram(cfg,'setWebhook',{url:webhookUrl,secret_token:cfg.secret,allowed_updates:['message']});
      const info = await telegram(cfg,'getWebhookInfo',{});
      if (info.url !== webhookUrl) throw Error('Webhook verification failed');
      const profileFailures = [];
      for (const [method,data] of [
        ['setMyName',{name:'SG Exclusive Drops'}],
        ['setMyDescription',{description:'SG Exclusive Drops by Seymore Green. Shop exclusive apparel and request one-of-a-kind custom designs. Official store: '+STOREFRONT}],
        ['setMyShortDescription',{short_description:'SG Exclusive Drops by Seymore Green | Shop: '+STOREFRONT}],
        ['setChatMenuButton',{menu_button:{type:'web_app',text:'Shop SG Exclusive Drops',web_app:{url:STOREFRONT}}}]
      ]) { try { await telegram(cfg,method,data); } catch { profileFailures.push(method); } }
      try { await telegram(cfg,'setMyCommands',{commands:[{command:'start',description:'Welcome and shopping menu'},{command:'menu',description:'Show shopping and support options'},{command:'help',description:'Get help'}]}); } catch {}
      return response(200,html('Webhook activated and verified for @SGExclusiveDropsBot! '+(profileFailures.length ? 'Some Telegram profile settings could not be updated: '+profileFailures.join(', ')+'. ' : 'Bot name, description and Shop menu button updated. ')+'Open the bot in Telegram, tap Start and test the menu.'),'text/html; charset=utf-8');
    } catch { return response(502,html('Telegram activation could not be verified. Check the BotFather token and try again.'),'text/html; charset=utf-8'); }
  }
  if (!equal(headers['x-telegram-bot-api-secret-token'],cfg.secret)) return response(403,'Unauthorized.');
  let update;
  try {update = JSON.parse(event.body);} catch {return response(400,'Invalid JSON.');}
  const msg = update?.message;
  if (!msg || msg.chat?.type !== 'private' || msg.from?.is_bot || !Number.isSafeInteger(msg.chat?.id)) return response(200,'OK');
  const text = typeof msg.text === 'string' ? replyFor(msg.text) : 'Thanks for sharing. I cannot inspect photos, files or voice notes automatically. Please send your reference to the team privately.\n\n'+handoff;
  try {await telegram(cfg,'sendMessage',{chat_id:msg.chat.id,text,reply_markup:keyboard(cfg),link_preview_options:{is_disabled:true}});}
  catch {return response(502,'Telegram reply failed.');}
  return response(200,'OK');
};
exports._test = {config,equal,replyFor,keyboard,PATH};
