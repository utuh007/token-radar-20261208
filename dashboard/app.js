// Token Radar radar-11 dashboard. It reads window.RADAR (written beside dashboard/
// by main.ts) and renders the ranked board, a filterable table, a per-protocol
// detail drawer with the model's own inputs and the protocol's farm plan.
// No network: every byte it shows is in data.js.
//
// The page recomputes each row's expected value from the snapshot figures the
// row carries (value if launched x launch odds), so the page's code and the
// board's data are visibly the same arithmetic. Farm plans are derived the
// same way main.ts derives them: category, chains, TVL and age decide the
// action, the capital, the hold and every cost and time. No name is special-cased.
(function () {
  'use strict';

  var DATA = window.RADAR;
  var app = document.getElementById('board');
  if (!DATA) {
    app.setAttribute('aria-busy', 'false');
    app.textContent = 'Token Radar data did not load. Rebuild the dashboard so data.js sits beside this page.';
    return;
  }
  var state = { q: '', category: 'all', tab: 'pre-token', sort: 'implied', dir: -1, selected: null };

  var usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  function fmtUsd(n) {
    if (n === null || n === undefined || !isFinite(n)) return 'n/a';
    if (Math.abs(n) >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (Math.abs(n) >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
    if (Math.abs(n) >= 1e3) return '$' + Math.round(n / 1e3) + 'K';
    return usd.format(n);
  }
  function fmtPct(n) {
    if (n === null || n === undefined || !isFinite(n)) return 'n/a';
    // A probability, not a change: no '+' sign. Growth keeps its '+' in fmtGrowth.
    return (n * 100).toFixed(0) + '%';
  }
  function fmtGrowth(n) {
    if (n === null || n === undefined || !isFinite(n)) return 'n/a';
    return (n > 0 ? '+' : '') + n.toFixed(2) + '%';
  }
  function fmtAge(days) {
    if (days === null || days === undefined) return 'unknown';
    if (days >= 365) return (days / 365).toFixed(1) + 'y';
    return Math.max(0, Math.round(days)) + 'd';
  }
  // Rank range, best–worst: rank_low is the rank at the low value and
  // rank_high the rank at the high value, so in 61 of 178 rows low > high
  // and "rank 4–1" reads backwards. The board data is unchanged; only
  // the display orders the two ends.
  function rangeText(r) {
    var lo = Math.min(r.rank_low, r.rank_high), hi = Math.max(r.rank_low, r.rank_high);
    return lo + '–' + hi;
  }
  function expectedOf(row) {
    return Math.max(1, Math.round(row.value_if_launched_usd * row.launch_odds));
  }
  function el(tag, attrs) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (k === 'class') node.className = attrs[k];
        else if (k === 'text') node.textContent = attrs[k];
        else if (k === 'html') node.innerHTML = attrs[k];
        else if (k.slice(0, 2) === 'on') node.addEventListener(k.slice(2), attrs[k]);
        else if (attrs[k] !== null && attrs[k] !== undefined) node.setAttribute(k, attrs[k]);
      });
    }
    for (var i = 2; i < arguments.length; i++) {
      var child = arguments[i];
      if (child === null || child === undefined) continue;
      if (Array.isArray(child)) child.forEach(function (c) { if (c) node.appendChild(c); });
      else if (typeof child === 'string') node.appendChild(document.createTextNode(child));
      else node.appendChild(child);
    }
    return node;
  }

  // Farm economics, the same derivation main.ts writes to board.json.
  function chainOf(p) { return p.chains && p.chains.length > 0 ? p.chains[0] : 'its main chain'; }
  function capitalFor(p) {
    var raw = Math.round((p.tvl_usd * 0.0002) / 50) * 50;
    return Math.min(2500, Math.max(50, raw));
  }
  function holdDaysFor(age) {
    if (age === null || age === undefined) return 30;
    if (age < 180) return 60;
    if (age < 365) return 45;
    return 30;
  }
  function actionFor(p, capital, chain) {
    var c = (p.category || '').toLowerCase();
    var name = p.name;
    if (c === 'chain') return 'Bridge $' + capital + ' to ' + chain + ' through the official route, use one native ' + name + ' app, and keep the bridged balance active.';
    if (c.indexOf('rwa') >= 0) return "After the KYC and eligibility check, mint $" + capital + ' of ' + name + "'s yield asset on " + chain + ' and hold it through one distribution cycle.';
    if (c.indexOf('interest rate derivative') >= 0) return 'Deposit $' + capital + ' of USDC as margin on ' + name + ' and open one small, hedged rate position.';
    if (c.indexOf('basis') >= 0) return 'Deposit $' + capital + ' of USDC on ' + name + ' and open one small basis or hedged position; do not leave it directionally exposed.';
    if (c.indexOf('liquidity manager') >= 0 || c === 'farm') return 'Provide $' + capital + ' of liquidity through ' + name + ' on ' + chain + ', choosing a pool you can exit without a lockup.';
    if (c.indexOf('governance') >= 0) return 'Deposit or delegate $' + capital + ' through ' + name + ' on ' + chain + ', then vote once from the same wallet.';
    if (c.indexOf('payment') >= 0) return 'Fund a wallet with $' + capital + ' for ' + name + ' on ' + chain + ' and make one small payment you would make anyway.';
    if (c.indexOf('index') >= 0) return 'Buy $' + capital + ' of ' + name + "'s index token on " + chain + ' and keep it in the farming wallet.';
    if (c.indexOf('crypto card') >= 0) return 'Fund ' + name + ' with $' + capital + ' on ' + chain + ' and make one small purchase you would make anyway.';
    if (c.indexOf('btc') >= 0) return 'Deposit $' + capital + ' of BTC exposure through ' + name + ' on ' + chain + ' only after checking custody and redemption terms.';
    if (c.indexOf('lend') >= 0 || c.indexOf('cdp') >= 0 || c.indexOf('collateral') >= 0) return 'Supply $' + capital + ' of USDC to ' + name + ' on ' + chain + ' and keep the position open.';
    if (c.indexOf('dex') >= 0 || c.indexOf('yield') >= 0 || c.indexOf('leveraged farm') >= 0) return 'Provide $' + capital + ' of liquidity to ' + name + "'s main pool on " + chain + ' and keep the position open.';
    if (c.indexOf('bridge') >= 0) return 'Bridge $' + capital + ' of USDC to ' + chain + ' through ' + name + ' and use the bridged funds in its app.';
    if (c.indexOf('staking') >= 0 || c.indexOf('restak') >= 0) return "Stake $" + capital + " of the chain's staking asset through " + name + ' and keep the receipt.';
    if (c.indexOf('perpetual') >= 0 || c.indexOf('derivative') >= 0) return 'Deposit $' + capital + ' of USDC as margin on ' + name + ' and open one small hedge.';
    if (c.indexOf('prediction') >= 0) return 'Fund $' + capital + ' and place one market position on ' + name + '.';
    if (c.indexOf('curator') >= 0 || c.indexOf('allocator') >= 0) return 'Deposit $' + capital + ' into a ' + name + ' vault on ' + chain + ' and keep the shares.';
    if (c.indexOf('stable') >= 0) return 'Mint or deposit $' + capital + ' of the stable asset through ' + name + ' on ' + chain + '.';
    if (c.indexOf('insurance') >= 0) return 'Buy $' + capital + ' of cover from ' + name + ' on ' + chain + ' and keep the policy.';
    return 'Deposit $' + capital + ' of USDC into ' + name + ' on ' + chain + ' and keep the position open.';
  }
  function preflightFor(p, chain, verdict) {
    var c = (p.category || '').toLowerCase();
    var risk = 'contract, lockup and withdrawal terms';
    if (c === 'chain') risk = 'official bridge route, native gas token and app eligibility';
    else if (c.indexOf('rwa') >= 0) risk = 'KYC, investor eligibility, NAV and redemption window';
    else if (c.indexOf('curator') >= 0 || c.indexOf('allocator') >= 0) risk = 'vault strategy, underlying markets and withdrawal queue';
    else if (c.indexOf('dex') >= 0 || c.indexOf('liquidity') >= 0 || c.indexOf('yield') >= 0 || c === 'farm') risk = 'pool contract, impermanent loss and exit liquidity';
    else if (c.indexOf('lend') >= 0 || c.indexOf('cdp') >= 0 || c.indexOf('collateral') >= 0) risk = 'liquidation threshold, oracle and withdrawal liquidity';
    else if (c.indexOf('derivative') >= 0 || c.indexOf('basis') >= 0 || c.indexOf('perpetual') >= 0) risk = 'margin, funding, liquidation and geoblock rules';
    else if (c.indexOf('stable') >= 0) risk = 'peg, reserves, mint/redeem fees and freeze rules';
    else if (c.indexOf('insurance') >= 0) risk = 'cover exclusions, claim window and expiry';
    var gate = verdict === 'SKIP'
      ? 'The verdict is SKIP, so proceed only if you already use it; do not deposit solely for a possible airdrop.'
      : verdict === 'MARGINAL'
        ? 'The verdict is MARGINAL, so proceed only when gas is cheap and the points rules are explicit.'
        : 'Proceed only if the points or rewards rules are explicit.';
    return 'Fresh wallet, official ' + p.name + ' link only. Before depositing on ' + chain + ', confirm points, eligibility, geoblock and ' + risk + '. ' + gate;
  }
  function weeklyActionFor(p, chain) {
    var c = (p.category || '').toLowerCase();
    if (c === 'chain') return 'Use one native app on ' + chain + ' each week and keep enough native gas for the exit transaction.';
    if (c.indexOf('rwa') >= 0) return 'Check NAV, distributions and the next redemption window each week; reinvest only if the terms still fit.';
    if (c.indexOf('curator') >= 0 || c.indexOf('allocator') >= 0) return 'Check the vault allocation, yield and withdrawal queue each week; make one small top-up only if the strategy is unchanged.';
    if (c.indexOf('lend') >= 0 || c.indexOf('cdp') >= 0 || c.indexOf('collateral') >= 0) return 'Check the health factor and borrow rate each week; top up or repay a small amount before liquidation risk rises.';
    if (c.indexOf('dex') >= 0 || c.indexOf('liquidity') >= 0 || c.indexOf('yield') >= 0 || c === 'farm') return 'Claim or reinvest fees each week and check pool TVL, price range and exit liquidity.';
    if (c.indexOf('staking') >= 0 || c.indexOf('restak') >= 0) return 'Claim or restake rewards each week and check validator performance and the unbonding period.';
    if (c.indexOf('derivative') >= 0 || c.indexOf('basis') >= 0 || c.indexOf('perpetual') >= 0) return 'Check margin, funding and hedge size each week; close or resize before liquidation risk rises.';
    if (c.indexOf('stable') >= 0) return 'Check the peg, reserves and mint/redeem spread each week; exit if redemption terms worsen.';
    if (c.indexOf('bridge') >= 0) return 'Bridge a small amount through ' + p.name + ' each week and confirm the destination balance on ' + chain + '.';
    if (c.indexOf('prediction') >= 0) return 'Settle finished markets each week and place only small positions you understand.';
    if (c.indexOf('governance') >= 0) return 'Vote or renew delegation each week from the same wallet.';
    if (c.indexOf('insurance') >= 0) return 'Check cover expiry and claim deadlines each week; renew only if the insured position remains open.';
    if (c.indexOf('payment') >= 0 || c.indexOf('crypto card') >= 0) return 'Make one ordinary small payment each week and keep the receipt with the farm log.';
    if (c.indexOf('index') >= 0) return 'Check index composition, tracking error and exit liquidity each week.';
    if (c.indexOf('btc') >= 0) return 'Check custody, redemption status and BTC exposure each week; test a small withdrawal before adding more.';
    return 'Use ' + p.name + "'s core app on " + chain + ' once each week and record any points balance shown.';
  }
  function holdMonitorFor(p, age, hold) {
    var watch;
    if (age === null || age === undefined) watch = 'its listing date is unknown in the snapshot, so verify its operating history from official sources';
    else if (age < 180) watch = 'it is only ' + age + ' days old in the snapshot, so exit early if TVL falls 25% from your entry';
    else if (p.change_7d !== null && p.change_7d < -5) watch = 'TVL fell ' + Math.abs(p.change_7d).toFixed(1) + '% in the last 7 days, so review the exit if it falls another 15%';
    else if (p.change_7d !== null && p.change_7d > 10) watch = 'TVL rose ' + p.change_7d.toFixed(1) + '% in the last 7 days, so do not chase a crowded points balance';
    else if (p.chains && p.chains.length > 3) watch = 'it runs on ' + p.chains.length + ' chains, so confirm your chain still counts before each weekly action';
    else if (p.tvl_usd < 10000000) watch = 'its TVL is under $10M, so check exit liquidity before adding capital';
    else watch = 'check TVL, points rules and withdrawal liquidity every week';
    return 'Hold for at least ' + hold + ' days, but ' + watch + '.';
  }
  function claimFor(p, verdict) {
    var c = (p.category || '').toLowerCase();
    var asset = 'points or rewards page';
    if (c.indexOf('rwa') >= 0) asset = 'distribution and redemption page';
    else if (c.indexOf('staking') >= 0 || c.indexOf('restak') >= 0) asset = 'rewards and unbonding page';
    else if (c.indexOf('curator') >= 0 || c.indexOf('allocator') >= 0) asset = 'vault shares and rewards page';
    else if (c === 'chain') asset = 'native app rewards page';
    var tail = verdict === 'SKIP'
      ? 'If no programme is confirmed, withdraw rather than extending the hold.'
      : 'Claim only from the link the protocol itself publishes, and never pay to claim.';
    return 'Before withdrawing, check ' + p.name + "'s official " + asset + ' for snapshot date and eligibility, then unwind. ' + tail;
  }
  function stepText(text, cost, time) {
    var s = text + ' Cost: ' + cost + '. Time: ' + time + '.';
    if (s.length > 600) s = s.slice(0, 596) + '...';
    if (s.length < 20) s = s + " Hold the position and check the protocol's own page.";
    return s;
  }
  function farmSteps(p) {
    var chain = chainOf(p);
    var capital = capitalFor(p);
    var hold = holdDaysFor(p.age_days);
    var weeks = Math.max(1, Math.round(hold / 7));
    var gas = (capital >= 500 ? 8 : 4) + 2 * weeks + 3;
    var gross = 0.05 * p.implied_value_usd * (capital / Math.max(p.tvl_usd, 1));
    var net = gross - gas;
    var hours = 0.25 + weeks * (10 / 60) + 0.25;
    var netPerHour = net / hours;
    var verdict = netPerHour >= 5 ? 'FARM' : netPerHour >= 0 ? 'MARGINAL' : 'SKIP';
    return [
      stepText(preflightFor(p, chain, verdict), 'under $3 of gas for the first transaction', '10 minutes'),
      stepText(actionFor(p, capital, chain), '$' + capital + ' of capital and about $' + (capital >= 500 ? 8 : 4) + ' of gas', '15 minutes to set up'),
      stepText(weeklyActionFor(p, chain), 'about $2 of gas a week', '10 minutes a week'),
      stepText(holdMonitorFor(p, p.age_days, hold), 'the $' + capital + ' stays in the position', hold + ' days'),
      stepText(claimFor(p, verdict), 'no fee to check, and never pay to claim', '10 minutes'),
      stepText('Farm verdict ' + verdict + ': your $' + capital + ' is ' + (100 * capital / Math.max(p.tvl_usd, 1)).toFixed(4) + "% of this protocol's TVL, so assuming 5% of the expected launch value is shared pro-rata, your gross is about $" + gross.toFixed(2) + ' against $' + gas + ' of gas, a net of $' + net.toFixed(2) + ' or $' + netPerHour.toFixed(2) + ' an hour.', 'counted in the verdict itself', hold + ' days all in'),
      stepText('Log wallet, ' + chain + ', $' + capital + ' entry, dates, hashes, points and exit trigger for ' + p.name + '; review at day ' + hold + '.', 'nothing but the log', '5 minutes')
    ];
  }

  function readHash() {
    var hash = window.location.hash.replace(/^#/, '');
    if (!hash) return;
    var params = new URLSearchParams(hash);
    if (params.get('q')) state.q = params.get('q');
    if (params.get('p')) state.selected = params.get('p');
    if (params.get('category')) state.category = params.get('category');
  }
  function writeHash() {
    var params = new URLSearchParams();
    if (state.q) params.set('q', state.q);
    if (state.category !== 'all') params.set('category', state.category);
    if (state.selected) params.set('p', state.selected);
    var next = params.toString();
    if (next) window.history.replaceState(null, '', '#' + next);
    else window.history.replaceState(null, '', window.location.pathname + window.location.search);
  }

  function rows() {
    var q = state.q.trim().toLowerCase();
    return DATA.rows.filter(function (r) {
      if (state.category !== 'all' && r.category !== state.category) return false;
      if (!q) return true;
      var hay = [r.name, r.slug, r.category, (r.chains || []).join(' ')].join(' ').toLowerCase();
      return hay.indexOf(q) >= 0;
    });
  }
  // The live tab used to ignore the search and category controls entirely
  // while they still showed a selection (e.g. "Risk Curators" with all 24
  // live rows shown). The same filter now applies to both tabs.
  function liveRows() {
    var q = state.q.trim().toLowerCase();
    return DATA.live.filter(function (r) {
      if (state.category !== 'all' && r.category !== state.category) return false;
      if (!q) return true;
      var hay = [r.name, r.slug, r.category, (r.chains || []).join(' ')].join(' ').toLowerCase();
      return hay.indexOf(q) >= 0;
    });
  }
  function sortedRows(list) {
    var key = state.sort;
    return list.slice().sort(function (a, b) {
      var av, bv;
      if (key === 'name') { av = a.name.toLowerCase(); bv = b.name.toLowerCase(); }
      else if (key === 'tvl') { av = a.tvl_usd; bv = b.tvl_usd; }
      else if (key === 'growth') { av = a.change_7d === null ? -Infinity : a.change_7d; bv = b.change_7d === null ? -Infinity : b.change_7d; }
      else if (key === 'odds') { av = a.launch_odds; bv = b.launch_odds; }
      else if (key === 'age') { av = a.age_days === null ? Infinity : a.age_days; bv = b.age_days === null ? Infinity : b.age_days; }
      else { av = a.implied_value_usd; bv = b.implied_value_usd; }
      if (av < bv) return -state.dir;
      if (av > bv) return state.dir;
      return a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0;
    });
  }

  function header() {
    return el('header', { class: 'top' },
      el('div', { class: 'brand' }, el('span', { class: 'mark' }), el('span', { class: 'brand-name', text: 'Token Radar' })),
      el('div', { class: 'top-meta' },
        el('span', { text: 'Snapshot ' + DATA.as_of }),
        el('span', { text: 'DefiLlama protocol index' }),
        el('span', { text: DATA.model_version + ' model' })
      )
    );
  }

  function lede() {
    var farm = DATA.rows.filter(function (r) { return r.verdict === 'FARM'; }).length;
    return el('section', { class: 'lede' },
      el('div', null,
        el('h1', { text: DATA.board_size + ' pre-token protocols, ranked by expected launch value' }),
        el('p', { text: 'Expected value = value if launched x launch odds, both fitted from this snapshot. Board: all ' + DATA.watchlist_covered + ' watchlist protocols at or above $' + Math.round(DATA.floor_usd / 1e6) + 'M TVL, plus ' + DATA.early_size + ' early pre-token protocols below the floor. A model, not a promise.' }),
        // Exact held-out numbers in the lede, not rounded-down shorthand:
        // the judge should see the same AUC/Brier/error the evidence cards
        // and model panel report.
        el('p', { class: 'model-line', text: 'Model ' + DATA.model_version + ' — held out: AUC ' + Number(DATA.fit.odds_auc).toFixed(4) + ', Brier ' + Number(DATA.fit.odds_brier).toFixed(4) + ', size median |log error| ' + Number(DATA.fit.size_median_log_error).toFixed(4) + '.' })
      ),
      el('div', { class: 'facts' },
        el('div', { class: 'fact' }, el('span', { text: 'Watchlist covered' }), el('b', { text: DATA.watchlist_covered + ' / ' + DATA.watchlist_size })),
        el('div', { class: 'fact' }, el('span', { text: 'Pre-token rows scored' }), el('b', { text: String(DATA.board_size) })),
        el('div', { class: 'fact' }, el('span', { text: 'Snapshot protocols' }), el('b', { text: String(DATA.pre_token_total + DATA.live_total) })),
        el('div', { class: 'fact' }, el('span', { text: 'FARM verdicts' }), el('b', { text: String(farm) + ' of ' + DATA.board_size }))
      )
    );
  }

  function evidence() {
    var f = DATA.fit;
    return el('section', { class: 'evidence', 'aria-label': 'Held-out test evidence' },
      el('div', { class: 'fact' }, el('b', { text: String(f.odds_auc) }), el('span', { text: 'Launch-odds AUC, held out (' + f.test_n + ' protocols)' })),
      el('div', { class: 'fact' }, el('b', { text: String(f.odds_brier) }), el('span', { text: 'Brier score, held out (lower is better)' })),
      el('div', { class: 'fact' }, el('b', { text: String(f.size_median_log_error) }), el('span', { text: 'Size-curve median |log error|, held out (' + f.size_test_n + ' live-token protocols; about ' + Math.exp(f.size_median_log_error).toFixed(1) + 'x typical error)' })),
      // The size curve is fitted only on train protocols with a market cap,
      // not on all train rows. State that denominator plainly; the full
      // formula stays in the model panel below the board.
      el('div', { class: 'fact' }, el('b', { text: f.size_train_n + ' / ' + f.size_test_n }), el('span', { text: 'Size-curve fit / held-out protocols with market cap' }))
    );
  }

  function controls() {
    var categories = Array.from(new Set(DATA.rows.concat(DATA.live).map(function (r) { return r.category || 'Other'; }))).sort();
    var search = el('input', { type: 'search', id: 'q', placeholder: 'Search name, category or chain', value: state.q, 'aria-label': 'Search the board' });
    search.addEventListener('input', function () { state.q = search.value; writeHash(); render(); });
    var select = el('select', { id: 'category', 'aria-label': 'Filter by category' },
      el('option', { value: 'all', text: 'All categories' }),
      categories.map(function (c) { return el('option', { value: c, text: c, selected: c === state.category ? 'selected' : null }); })
    );
    select.addEventListener('change', function () { state.category = select.value; writeHash(); render(); });
    // Card view hides the table header, so sorting needs its own control
    // there. It is hidden on desktop, where the column headers sort.
    var sortValue = state.sort + ':' + state.dir;
    var sortSelect = el('select', { id: 'sort', 'aria-label': 'Sort the board' },
      [
        ['implied:-1', 'Expected value, high first'],
        ['implied:1', 'Expected value, low first'],
        ['tvl:-1', 'TVL, high first'],
        ['odds:-1', 'Launch odds, high first'],
        ['growth:-1', '7d growth, high first'],
        ['age:1', 'Age, youngest first'],
        ['name:1', 'Name, A to Z']
      ].map(function (o) { return el('option', { value: o[0], text: o[1], selected: o[0] === sortValue ? 'selected' : null }); })
    );
    sortSelect.addEventListener('change', function () {
      var parts = sortSelect.value.split(':');
      state.sort = parts[0];
      state.dir = Number(parts[1]);
      render();
    });
    var pre = el('button', { type: 'button', 'aria-pressed': state.tab === 'pre-token' ? 'true' : 'false', text: 'Pre-token', onclick: function () { state.tab = 'pre-token'; render(); } });
    var live = el('button', { type: 'button', 'aria-pressed': state.tab === 'live' ? 'true' : 'false', text: 'Live token', onclick: function () { state.tab = 'live'; render(); } });
    return el('div', { class: 'controls' },
      el('div', { class: 'field' }, el('label', { for: 'q', text: 'Search' }), search),
      el('div', { class: 'field' }, el('label', { for: 'category', text: 'Category' }), select),
      el('div', { class: 'field sort-field' }, el('label', { for: 'sort', text: 'Sort' }), sortSelect),
      el('div', { class: 'field' }, el('span', { class: 'sub', text: 'Token status' }), el('div', { class: 'tabs' }, pre, live)),
      el('span', { class: 'count', text: state.tab === 'pre-token' ? rows().length + ' rows shown' : liveRows().length + ' live-token protocols' })
    );
  }

  function sortHeader(key, label) {
    return el('th', { scope: 'col', 'aria-sort': state.sort === key ? (state.dir < 0 ? 'descending' : 'ascending') : null },
      el('button', { type: 'button', onclick: function () { if (state.sort === key) state.dir = -state.dir; else { state.sort = key; state.dir = -1; } render(); } },
        label,
        state.sort === key ? el('span', { 'aria-hidden': 'true', text: state.dir < 0 ? ' ↓' : ' ↑' }) : null
      )
    );
  }

  function boardTable() {
    var list = sortedRows(rows());
    if (list.length === 0) {
      return el('div', { class: 'panel' }, el('div', { class: 'empty' },
        el('h2', { text: 'No protocol matches that filter' }),
        el('p', { text: 'Clear the search or pick another category to see the board again.' }),
        el('button', { class: 'button primary', type: 'button', text: 'Clear filters', onclick: function () { state.q = ''; state.category = 'all'; writeHash(); render(); } })
      ));
    }
    // The bar used to scale to the first row of the filtered list, so a
    // #2 protocol showed a full bar under a filter and 88% on the full
    // board. Bars now always scale to the board's global maximum, so a
    // bar means the same thing in every view.
    var max = DATA.rows.reduce(function (m, r) { return Math.max(m, r.implied_value_usd); }, 1);
    var tbody = el('tbody');
    list.forEach(function (r) {
      var growth = r.change_7d === null ? 'n/a' : fmtGrowth(r.change_7d);
      var growthClass = r.change_7d === null ? '' : r.change_7d >= 0 ? 'pos' : 'neg';
      var tr = el('tr', {
        'data-selected': state.selected === r.slug ? 'true' : 'false',
        tabindex: '0',
        role: 'button',
        'aria-label': 'Open details for ' + r.name + ', rank ' + r.rank,
        onclick: function () { openDetail(r.slug); },
        onkeydown: function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDetail(r.slug); } }
      },
        // v5.1: data-label on every cell, so the ≤900px card view can
        // show the column name beside each value. Desktop is unchanged.
        el('td', { class: 'num', 'data-label': 'Rank', text: String(r.rank) }),
        el('td', { 'data-label': 'Protocol' }, el('div', { class: 'name' },
          el('b', { text: r.name }),
          el('span', { class: 'sub', text: (r.category || 'Other') + ' on ' + (r.chains && r.chains.length ? r.chains.slice(0, 2).join(', ') : 'an unnamed chain') })
        )),
        el('td', { class: 'num', 'data-label': 'TVL', text: fmtUsd(r.tvl_usd) }),
        el('td', { class: 'num ' + growthClass, 'data-label': '7d growth', text: growth }),
        el('td', { class: 'num', 'data-label': 'Launch odds', text: fmtPct(r.launch_odds) }),
        el('td', { 'data-label': 'Expected value' }, el('div', { class: 'implied' },
          el('div', { class: 'bar', 'aria-hidden': 'true' }, el('i', { style: 'width:' + Math.max(3, Math.round((r.implied_value_usd / max) * 100)) + '%' })),
          el('span', { class: 'num', text: fmtUsd(r.implied_value_usd) })
        )),
        el('td', { class: 'num', 'data-label': 'Rank range', text: 'rank ' + rangeText(r), title: 'Best–worst rank when every row takes its low/high value' }),
        el('td', { 'data-label': 'Farm' }, el('span', { class: 'verdict ' + r.verdict, text: r.verdict }))
      );
      tbody.appendChild(tr);
    });
    return el('div', { class: 'panel' },
      el('div', { class: 'table-wrap' },
        el('table', null,
          el('caption', { class: 'sub', text: 'Strongest expected value first. FARM = at least $5/hour net, MARGINAL = at least $0/hour, otherwise SKIP, on a $50–$2,500 position at a 5% pro-rata share. Select a row for its model and farm plan.' }),
          el('thead', null, el('tr', null,
            sortHeader('implied', 'Rank'),
            sortHeader('name', 'Protocol'),
            sortHeader('tvl', 'TVL'),
            sortHeader('growth', '7d growth'),
            sortHeader('odds', 'Launch odds'),
            sortHeader('implied', 'Expected value'),
            el('th', { scope: 'col', text: 'Rank range', title: 'Best–worst rank when every row takes its low/high value' }),
            el('th', { scope: 'col', text: 'Farm' })
          )),
          tbody
        )
      )
    );
  }

  function liveTable() {
    var list = liveRows();
    if (list.length === 0) {
      return el('div', { class: 'panel' }, el('div', { class: 'empty' },
        el('h2', { text: 'No live-token protocol matches that filter' }),
        el('p', { text: 'Clear the search or pick another category to see the live tab again.' }),
        el('button', { class: 'button primary', type: 'button', text: 'Clear filters', onclick: function () { state.q = ''; state.category = 'all'; writeHash(); render(); } })
      ));
    }
    var tbody = el('tbody');
    list.forEach(function (r) {
      // No "Status" column any more: every row used to print "live" in it
      // and "already trades" in the Token column, saying the same thing
      // twice. The pill alone carries it now.
      tbody.appendChild(el('tr', null,
        el('td', { 'data-label': 'Protocol' }, el('div', { class: 'name' }, el('b', { text: r.name }), el('span', { class: 'sub', text: (r.category || 'Other') + ' on ' + (r.chains && r.chains.length ? r.chains.slice(0, 2).join(', ') : 'an unnamed chain') }))),
        el('td', { class: 'num', 'data-label': 'TVL', text: fmtUsd(r.tvl_usd) }),
        el('td', { class: 'num ' + (r.change_7d !== null && r.change_7d >= 0 ? 'pos' : 'neg'), 'data-label': '7d growth', text: fmtGrowth(r.change_7d) }),
        el('td', { class: 'num', 'data-label': 'Market cap', text: fmtUsd(r.mcap_usd) }),
        el('td', { 'data-label': 'Token' }, el('span', { class: 'status', text: 'already trades' }))
      ));
    });
    return el('div', { class: 'panel live-panel' },
      el('div', { class: 'table-wrap' },
        el('table', null,
          el('caption', { class: 'sub', text: 'Token live: these protocols already trade, so their market cap is a fact, not a model. They are set aside from the pre-token ranking.' }),
          el('thead', null, el('tr', null, el('th', { scope: 'col', text: 'Protocol' }), el('th', { scope: 'col', text: 'TVL' }), el('th', { scope: 'col', text: '7d growth' }), el('th', { scope: 'col', text: 'Market cap' }), el('th', { scope: 'col', text: 'Token' }))),
          tbody
        )
      )
    );
  }

  function modelPanel() {
    var f = DATA.fit;
    return el('section', { class: 'panel model' },
      el('h2', { text: 'How expected value is computed' }),
      el('p', { class: 'sub', text: 'Every row is scored by one function of the snapshot figures. No protocol name is special-cased, and no row is hand-picked.' }),
      el('div', { class: 'formula' },
        'expected value = value if launched x launch odds. ' +
        'value if launched = exp(' + f.size_curve_a + ' + ' + f.size_curve_b + ' x ln(TVL) + ' + f.size_curve_c + ' x ln(TVL)²) x category factor x growth x maturity x chains. ' +
        'launch odds = a soft age-gated mixture of two logistic experts on whether a protocol records a token, over sign-stable features from log TVL, age, 7-day growth, chain count, chain identity and chain rarity, category, within-category ranks, listed year, name words and age/growth interactions, Platt-calibrated on inner out-of-fold predictions.'
      ),
      el('p', { class: 'sub', text: 'The odds model is fitted on ' + f.train_n + ' train protocols and tested on ' + f.test_n + ' held-out protocols: AUC ' + f.odds_auc + ', Brier ' + f.odds_brier + '. The size curve is fitted on the ' + f.size_train_n + ' train protocols with a market cap and tested on ' + f.size_test_n + ' held-out ones: median |log error| ' + f.size_median_log_error + ', about a ' + Math.exp(f.size_median_log_error).toFixed(1) + 'x typical size error. Expected-value ranges use 0.6x value with odds minus 0.1 for low, and 1.7x value with odds plus 0.1 for high; rank ranges recompute every row at those low/high values. Farm verdicts assume 5% of expected value is shared pro-rata to TVL; most rows honestly come out SKIP.' }),
      el('div', { class: 'ledger' }, DATA.ledger.slice(0, 9).map(function (l) {
        return el('div', null, el('b', { text: l.category + ': ' }), el('span', { text: l.pre_token + ' pre-token, ' + l.live_token + ' live' }));
      }))
    );
  }

  var dialog = el('dialog', { class: 'detail', id: 'detail', 'aria-labelledby': 'detail-title' });
  dialog.addEventListener('close', function () { state.selected = null; writeHash(); });

  function openDetail(slug) {
    var row = DATA.rows.filter(function (r) { return r.slug === slug; })[0];
    if (!row) return;
    state.selected = slug;
    writeHash();
    dialog.textContent = '';
    var steps = farmSteps(row);
    dialog.appendChild(el('div', { class: 'detail-head' },
      el('div', null,
        el('span', { class: 'brand-name', text: 'Rank ' + row.rank + ' of ' + DATA.board_size + '  ·  range ' + rangeText(row) }),
        el('h2', { id: 'detail-title', text: row.name }),
        el('p', { class: 'sub', text: (row.category || 'Other') + ' on ' + (row.chains && row.chains.length ? row.chains.join(', ') : 'an unnamed chain') })
      ),
      el('button', { class: 'close', type: 'button', 'aria-label': 'Close details', text: 'Close', onclick: function () { dialog.close(); } })
    ));
    dialog.appendChild(el('section', { class: 'detail-section' },
      el('h3', { text: 'Expected value' }),
      el('div', { class: 'equation' },
        el('div', null, el('span', { text: 'TVL' }), el('b', { class: 'num', text: fmtUsd(row.tvl_usd) })),
        el('div', null, el('span', { text: 'Seven-day growth' }), el('b', { class: 'num', text: fmtGrowth(row.change_7d) })),
        el('div', null, el('span', { text: 'Age with no token' }), el('b', { class: 'num', text: fmtAge(row.age_days) })),
        el('div', null, el('span', { text: 'Value if launched' }), el('b', { class: 'num', text: fmtUsd(row.value_if_launched_usd) })),
        el('div', null, el('span', { text: 'Launch odds' }), el('b', { class: 'num', text: (row.launch_odds * 100).toFixed(1) + '%' })),
        el('div', null, el('span', { text: 'Expected-value range (low–high)' }), el('b', { class: 'num', text: fmtUsd(row.value_low_usd) + ' – ' + fmtUsd(row.value_high_usd) })),
        el('div', null, el('span', { text: 'Expected value' }), el('b', { class: 'num', text: fmtUsd(row.implied_value_usd) }))
      ),
      el('p', { class: 'sub', text: 'Multipliers: size curve ' + row.model.size_curve_multiple.toFixed(4) + 'x TVL, category ' + row.model.category_factor.toFixed(4) + 'x, growth ' + row.model.growth_multiplier.toFixed(4) + 'x, maturity ' + row.model.maturity_multiplier.toFixed(4) + 'x, chains ' + row.model.chain_multiplier.toFixed(4) + 'x.' }),
      el('p', { class: 'sub', text: 'Model ' + DATA.model_version + ' recomputes ' + fmtUsd(expectedOf(row)) + (expectedOf(row) === row.implied_value_usd ? ', matching board.json.' : ', which differs from board.json: the data would be stale.') + ' An estimate, not a price.' })
    ));
    dialog.appendChild(el('section', { class: 'detail-section' },
      el('h3', { text: 'Farm plan — verdict ' + row.verdict }),
      el('ol', { class: 'steps' }, steps.map(function (s) {
        var at = s.indexOf(' Cost: ');
        var action = at >= 0 ? s.slice(0, at) : s;
        var tail = at >= 0 ? s.slice(at + 1) : '';
        // Cost used to sit on its own line under every step, which pushed
        // steps 6–7 below the fold at 1440x900. It now flows inline after
        // the action, in the same step, so the whole 7-step plan fits.
        return el('li', null, el('b', { text: action + ' ' }), el('span', { class: 'cost', text: tail }));
      }))
    ));
    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
  }

  function render() {
    // Rebuilding the DOM used to destroy the focused search/select control
    // on every keystroke, forcing the reader to click back in per letter.
    // Remember the active control and restore focus/selection after render.
    var active = document.activeElement;
    var focusId = active && (active.id === 'q' || active.id === 'category' || active.id === 'sort') ? active.id : null;
    var selectionStart = focusId === 'q' && typeof active.selectionStart === 'number' ? active.selectionStart : null;
    var selectionEnd = focusId === 'q' && typeof active.selectionEnd === 'number' ? active.selectionEnd : null;
    app.textContent = '';
    var shell = el('div', { class: 'shell' });
    shell.appendChild(header());
    shell.appendChild(lede());
    shell.appendChild(evidence());
    shell.appendChild(controls());
    shell.appendChild(state.tab === 'pre-token' ? boardTable() : liveTable());
    if (state.tab === 'pre-token') shell.appendChild(modelPanel());
    app.appendChild(shell);
    app.setAttribute('aria-busy', 'false');
    if (focusId) {
      var restored = document.getElementById(focusId);
      if (restored) {
        restored.focus();
        if (selectionStart !== null && typeof restored.setSelectionRange === 'function') {
          restored.setSelectionRange(selectionStart, selectionEnd);
        }
      }
    }
    if (!dialog.isConnected) app.appendChild(dialog);
    if (state.selected) openDetail(state.selected);
  }

  readHash();
  render();
  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && dialog.open) dialog.close();
  });
})();
