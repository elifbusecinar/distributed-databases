/* CONSOLIDATED LOGIC FOR DISTRIBUTED DB EXPLORER */

// --- GLOBAL STATE ---
let currentView = 'cap';
let currentDB = 'dynamo';
let typeSpeed = 50;
let terminalQueue = [];
let isTyping = false;
let selectedCapItem = null; // 'C','A','P','CA','CP','AP'
let activeCapTab = 'info';

// --- DATA: CAP THEOREM ---
const CAP_DATA = {
  C: {
    title: 'Consistency',
    tag: 'Strong Correctness',
    desc: 'Every read receives the most recent write or an error. In a consistent system, all nodes return the same data at any given time. Once a write is acknowledged, all subsequent reads from any node must reflect that write.',
    bars: { C: 100, A: 40, P: 50 },
    systems: [
      { name: 'PostgreSQL', icon: 'Pg', desc: 'ACID compliant, single-master primary/secondary replication.' },
      { name: 'MySQL (Group Replication)', icon: 'My', desc: 'Synchronous replication for high consistency.' },
      { name: 'MongoDB (Strict)', icon: 'Mg', desc: 'Configurable for strong consistency with majority reads.' }
    ]
  },
  A: {
    title: 'Availability',
    tag: 'Always Responsive',
    desc: 'Every request receives a (non-error) response, without the guarantee that it contains the most recent write. High availability systems prioritize uptime over absolute data freshness, ensuring users are never blocked.',
    bars: { C: 30, A: 100, P: 80 },
    systems: [
      { name: 'DynamoDB', icon: 'Dy', desc: 'Highly available KV store, eventually consistent by default.' },
      { name: 'Cassandra', icon: 'Ca', desc: 'Peer-to-peer ring architecture with no single point of failure.' },
      { name: 'CouchDB', icon: 'Co', desc: 'HTTP-based DB optimized for always-on sync and availability.' }
    ]
  },
  P: {
    title: 'Partition Tolerance',
    tag: 'Network Resilient',
    desc: 'The system continues to operate despite an arbitrary number of messages being dropped or delayed by the network between nodes. In modern distributed systems, network partitions are inevitable; the real choice is between C and A.',
    bars: { C: 50, A: 50, P: 100 },
    systems: [
      { name: 'Zookeeper', icon: 'Zk', desc: 'CP system used for distributed coordination and locking.' },
      { name: 'Etcd', icon: 'Et', desc: 'Strongly consistent KV store used as the backbone of Kubernetes.' },
      { name: 'Riak', icon: 'Rk', desc: 'Distributed NoSQL DB built for massive partition tolerance.' }
    ]
  },
  CA: {
    title: 'CA Systems',
    tag: 'Consistency + Availability',
    desc: 'Classic relational databases on a single server. They provide strong consistency and high availability but fail if the network between nodes is split. In a distributed context, true CA is impossible because network failures will eventually occur.',
    bars: { C: 95, A: 95, P: 10 },
    systems: [
      { name: 'SQLite', icon: 'Sl', desc: 'Single-node embedded DB. Ultimate CA, Zero P.' },
      { name: 'Single-Cluster Oracle', icon: 'Or', desc: 'High availability within a single, reliable network fabric.' }
    ]
  },
  CP: {
    title: 'CP Systems',
    tag: 'Consistency + Partition Tolerance',
    desc: 'When a network partition occurs, the system shuts down non-conforming nodes to maintain data integrity. It chooses being "correct" over being "available". Critical for financial ledgers or system orchestration.',
    bars: { C: 95, A: 30, P: 95 },
    systems: [
      { name: 'HBase', icon: 'Hb', desc: 'Columnar store requiring high consistency across Hadoop.' },
      { name: 'MongoDB (Replica Sets)', icon: 'Mg', desc: 'Defaults to CP during primary elections if partition occurs.' },
      { name: 'Redis (Sentinel)', icon: 'Re', desc: 'Can be configured for strong consistency during partitions.' }
    ]
  },
  AP: {
    title: 'AP Systems',
    tag: 'Availability + Partition Tolerance',
    desc: 'System remains available during a network split but may return stale data. Once the partition is healed, the system resolves conflicts (eventual consistency). Ideal for global-scale apps like social media or retail.',
    bars: { C: 30, A: 95, P: 95 },
    systems: [
      { name: 'Cassandra (Default)', icon: 'Ca', desc: 'Natively AP. Optimized for high-velocity writes and uptime.' },
      { name: 'Amazon DynamoDB', icon: 'Dy', desc: 'Managed serverless DB designed for 99.999% availability.' },
      { name: 'Voldemort', icon: 'Vl', desc: 'LinkedIn’s distributed KV store, predecessor to many AP systems.' }
    ]
  }
};

// --- DATA: TERMINAL ---
const DB_CONFIG = {
  dynamo: {
    name: 'Amazon DynamoDB',
    desc: 'Key-value & document store. AP system — eventual consistency. Managed by AWS, zero infra overhead.',
    prompt: 'dynamo>',
    engineLabel: 'DYNAMODB',
    lat: '1–4ms',
    rep: '3 replicas (async)',
    con: 'Eventual (default)',
    commands: [
      { tag: 'CREATE TABLE', label: 'Define Users table', key: 'create-table' },
      { tag: 'PUT ITEM', label: 'Insert new record', key: 'put-item' },
      { tag: 'GET ITEM', label: 'PK lookup', key: 'get-item' },
      { tag: 'QUERY', label: 'Filtered read', key: 'query' },
      { tag: 'SCAN', label: 'Full table scan ⚠', key: 'scan' },
      { tag: 'DELETE', label: 'Delete an item', key: 'delete-item' },
    ]
  },
  cassandra: {
    name: 'Apache Cassandra',
    desc: 'Wide-column store. AP system — tunable consistency per query. Peer-to-peer ring architecture, no single point of failure. Linear scalability.',
    prompt: 'cqlsh>',
    engineLabel: 'CASSANDRA',
    lat: '2–6ms',
    rep: 'RF=3 (Quorum)',
    con: 'Tunable (LOCAL_ONE)',
    commands: [
      { tag: 'CREATE KS', label: 'Create keyspace', key: 'create-ks' },
      { tag: 'CREATE TABLE', label: 'Define CQL table', key: 'cql-table' },
      { tag: 'INSERT', label: 'Insert wide row', key: 'cql-insert' },
      { tag: 'SELECT', label: 'Partition key select', key: 'cql-select' },
      { tag: 'CONSISTENCY', label: 'Set QUORUM level', key: 'cql-consistency' },
      { tag: 'DESCRIBE', label: 'Describe table schema', key: 'cql-describe' },
    ]
  }
};

const RESPONSES = {
  'create-table': [
    { t: 'comment', v: '# Initializing DynamoDB table definition...' },
    { t: 'cmd', v: 'aws dynamodb create-table --table-name Users \\' },
    { t: 'cmd', v: '  --attribute-definitions AttributeName=uid,AttributeType=S \\' },
    { t: 'cmd', v: '  --key-schema AttributeName=uid,KeyType=HASH \\' },
    { t: 'cmd', v: '  --billing-mode PAY_PER_REQUEST' },
    { t: 'pause', v: 800 },
    { t: 'ok', v: '✓ Table "Users" status: ACTIVE' },
    { t: 'res', v: '  ARN: arn:aws:dynamodb:us-east-1:12345:table/Users' },
    { t: 'pipeline', v: 'write' }
  ],
  'put-item': [
    { t: 'comment', v: '# Performing single-item write...' },
    { t: 'cmd', v: 'table.put_item(Item={"uid": "u-99", "name": "Antigravity", "role": "AI"})' },
    { t: 'pause', v: 500 },
    { t: 'ok', v: '✓ Write Successful (HTTP 200)' },
    { t: 'res', v: '  ConsumedWCU: 1.0  |  Latency: 3ms' },
    { t: 'pipeline', v: 'write' }
  ],
  'get-item': [
    { t: 'comment', v: '# Point-in-time point lookup...' },
    { t: 'cmd', v: 'table.get_item(Key={"uid": "u-99"})' },
    { t: 'pause', v: 400 },
    { t: 'ok', v: '✓ Item Retrieved' },
    { t: 'res', v: '  { "uid": "u-99", "name": "Antigravity", "role": "AI" }' },
    { t: 'res', v: '  Consistency: Eventually Consistent (Stale Cache Chance: 0.1%)' },
    { t: 'pipeline', v: 'read' }
  ],
  'query': [
    { t: 'comment', v: '# Executing index-backed query...' },
    { t: 'cmd', v: 'table.query(KeyConditionExpression=Key("role").eq("AI"))' },
    { t: 'pause', v: 600 },
    { t: 'ok', v: '✓ Query complete: 14 matches' },
    { t: 'res', v: '  RCU Consumed: 2.5  |  ScannedItems: 14' },
    { t: 'pipeline', v: 'read' }
  ],
  'scan': [
    { t: 'comment', v: '# ⚠ WARNING: Full table scan initiated...' },
    { t: 'cmd', v: 'table.scan()' },
    { t: 'pause', v: 1500 },
    { t: 'warn', v: '⚠ Scan finished: 1,240 items read.' },
    { t: 'err', v: '  ✗ PERFORMANCE ALERT: Avoid scans in production.' },
    { t: 'res', v: '  Latency: 184ms  |  RCU: 124.0' },
    { t: 'pipeline', v: 'read' }
  ],
  'delete-item': [
    { t: 'comment', v: '# Deleting item by primary key...' },
    { t: 'cmd', v: 'table.delete_item(Key={"uid": "u-99"})' },
    { t: 'pause', v: 400 },
    { t: 'ok', v: '✓ Item deleted (HTTP 200 OK)' },
    { t: 'res', v: '  ConsumedWCU: 1.0  |  Latency: 2ms' },
    { t: 'pipeline', v: 'write' }
  ],
  'create-ks': [
    { t: 'comment', v: '-- Initializing Cassandra Keyspace with RF=3' },
    { t: 'cmd', v: "CREATE KEYSPACE d_store WITH replication = {'class': 'NetworkTopologyStrategy', 'dc1': 3};" },
    { t: 'pause', v: 700 },
    { t: 'ok', v: '✓ Keyspace "d_store" initialized across 3 nodes.' },
    { t: 'pipeline', v: 'write' }
  ],
  'cql-table': [
    { t: 'comment', v: '-- Defining wide-column schema...' },
    { t: 'cmd', v: 'CREATE TABLE d_store.users (id uuid PRIMARY KEY, name text, status text);' },
    { t: 'pause', v: 600 },
    { t: 'ok', v: '✓ Table created. Bloom filter ratio: 0.01' },
    { t: 'pipeline', v: 'write' }
  ],
  'cql-insert': [
    { t: 'comment', v: '-- Inserting row into partition ring...' },
    { t: 'cmd', v: "INSERT INTO d_store.users (id, name, status) VALUES (uuid(), 'Orbit', 'Online');" },
    { t: 'pause', v: 400 },
    { t: 'ok', v: '✓ Row inserted. Replicated to Nodes [A, B, D].' },
    { t: 'pipeline', v: 'write' }
  ],
  'cql-select': [
    { t: 'comment', v: '-- Querying by partition key...' },
    { t: 'cmd', v: 'SELECT * FROM d_store.users WHERE id = 1234-abcd;' },
    { t: 'pause', v: 500 },
    { t: 'ok', v: '✓ 1 row returned (QUORUM ACHIEVED)' },
    { t: 'res', v: '  id: 1234-abcd | name: Orbit | status: Online' },
    { t: 'pipeline', v: 'read' }
  ],
  'cql-consistency': [
    { t: 'comment', v: '-- Tuning session consistency level...' },
    { t: 'cmd', v: 'CONSISTENCY LOCAL_QUORUM;' },
    { t: 'pause', v: 300 },
    { t: 'ok', v: '✓ Active consistency set to LOCAL_QUORUM.' },
    { t: 'res', v: '  Ensures majority nodes in local DC acknowledge write.' },
    { t: 'pipeline', v: 'write' }
  ],
  'cql-describe': [
    { t: 'comment', v: '-- Inspecting wide-column schema...' },
    { t: 'cmd', v: 'DESCRIBE TABLE d_store.users;' },
    { t: 'pause', v: 400 },
    { t: 'ok', v: '✓ Schema Summary:' },
    { t: 'res', v: '  CREATE TABLE d_store.users (' },
    { t: 'res', v: '    id uuid PRIMARY KEY,' },
    { t: 'res', v: '    name text,' },
    { t: 'res', v: '    status text' },
    { t: 'res', v: "  ) WITH compaction = {'class': 'SizeTieredCompactionStrategy'};" },
    { t: 'pipeline', v: 'read' }
  ]
};

// --- INITIALIZATION ---
document.addEventListener('DOMContentLoaded', () => {
  renderCapExplorer();
  switchDB('dynamo');

  // Input listener
  const input = document.getElementById('terminal-input');
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') handleInput();
  });
});

// --- NAVIGATION ---
function switchView(view) {
  currentView = view;
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.getElementById(`view-${view}`).classList.add('active');

  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById(`nav-${view}`).classList.add('active');
}

// --- CAP EXPLORER LOGIC ---
function selectNode(node) {
  selectedCapItem = (selectedCapItem === node) ? null : node;
  renderCapExplorer();
}

function selectZone(zone) {
  selectedCapItem = (selectedCapItem === zone) ? null : zone;
  renderCapExplorer();
}

function showCapTab(tab) {
  activeCapTab = tab;
  document.querySelectorAll('.panel-tab').forEach(t => t.classList.remove('active'));
  document.getElementById(`tab-${tab}`).classList.add('active');
  renderCapExplorer();
}

function renderCapExplorer() {
  // Reset all UI classes first
  document.querySelectorAll('.node').forEach(n => {
    n.classList.remove('active', 'active-C', 'active-A', 'active-P');
  });
  document.querySelectorAll('.svg-zone').forEach(z => {
    z.classList.remove('active-CA', 'active-CP', 'active-AP');
  });
  document.querySelectorAll('.svg-label').forEach(l => l.classList.remove('lit'));
  document.querySelectorAll('.pill').forEach(p => {
    p.classList.remove('active-CA', 'active-CP', 'active-AP');
  });

  if (selectedCapItem) {
    // Highlight based on selection
    if (selectedCapItem.length === 1) {
      document.getElementById(`node-${selectedCapItem}`).classList.add('active', `active-${selectedCapItem}`);
    } else {
      document.getElementById(`zone-${selectedCapItem}`).classList.add(`active-${selectedCapItem}`);
      document.getElementById(`svg-text-${selectedCapItem}`).classList.add('lit');
      // For a zone, light up the two relevant nodes too
      const nodes = selectedCapItem === 'CA' ? ['C', 'A'] : selectedCapItem === 'CP' ? ['C', 'P'] : ['A', 'P'];
      nodes.forEach(n => document.getElementById(`node-${n}`).classList.add('active', `active-${n}`));
      // Light up pill
      document.querySelector(`.pill[onclick="selectZone('${selectedCapItem}')"]`).classList.add(`active-${selectedCapItem}`);
    }
    renderCapPanelContent();
  } else {
    document.getElementById('cap-panel-content').innerHTML = `
      <div style="text-align:center; padding: 2rem; color: var(--text-dim)">
        <p>Click a <strong>Vertex</strong> to explore its properties, or a <strong>Zone</strong> to see how systems manage trade-offs.</p>
      </div>
    `;
  }
}

function renderCapPanelContent() {
  const data = CAP_DATA[selectedCapItem];
  const container = document.getElementById('cap-panel-content');

  if (activeCapTab === 'info') {
    container.innerHTML = `
      <div class="def-card" style="border-left-color: var(--${getColor(selectedCapItem)})">
        <h4>${selectedCapItem.length === 1 ? 'Property' : 'System Architecture'}</h4>
        <h3>${data.title}</h3>
        <p style="color:var(--text-primary); font-weight:600; margin-bottom: 0.5rem">${data.tag}</p>
        <p>${data.desc}</p>
      </div>
    `;
  } else if (activeCapTab === 'systems') {
    container.innerHTML = `
      <h4 class="section-title">Common Implementations</h4>
      <div class="sys-list">
        ${data.systems.map(s => `
          <div class="sys-item">
            <div class="sys-icon">${s.icon}</div>
            <div class="sys-info">
              <h5>${s.name}</h5>
              <p>${s.desc}</p>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  } else if (activeCapTab === 'profile') {
    container.innerHTML = `
      <h4 class="section-title">Trade-off Spectrum</h4>
      <div class="profile-bars">
        ${Object.entries(data.bars).map(([k, v]) => `
          <div class="profile-bar">
            <div class="bar-header"><span>${k === 'C' ? 'Consistency' : k === 'A' ? 'Availability' : 'Partition Tolerance'}</span><span>${v}%</span></div>
            <div class="bar-track"><div class="bar-fill ${k}" style="width: ${v}%"></div></div>
          </div>
        `).join('')}
      </div>
      <p style="font-size: 0.8rem; color: var(--text-dim); margin-top: 1.5rem;">
        Higher values indicate stronger guarantees for that specific property within this selection.
      </p>
    `;
  }
}

function getColor(key) {
  if (key.includes('C')) return 'accent';
  if (key.includes('A')) return 'sage';
  if (key.includes('P')) return 'blue';
  return 'accent';
}

// --- TERMINAL SIMULATION LOGIC ---
function switchDB(db) {
  currentDB = db;
  const cfg = DB_CONFIG[db];

  // UI Update
  document.querySelectorAll('.db-tab').forEach(t => {
    t.classList.toggle('active', t.dataset.db === db);
  });

  document.getElementById('engine-badge').innerText = cfg.engineLabel;
  document.getElementById('prompt').innerText = cfg.prompt;
  document.getElementById('engine-name').innerText = cfg.name;
  document.getElementById('engine-desc').innerText = cfg.desc;

  document.getElementById('met-lat').innerText = cfg.lat;
  document.getElementById('met-rep').innerText = cfg.rep;
  document.getElementById('met-con').innerText = cfg.con;

  renderCmdList();
  clearTerminal();

  enqueueTerminal([
    { t: 'ok', v: `✓ SYSTEM CONNECTED: ${cfg.engineLabel} :: Cluster_Region: eu-west-1` },
    { t: 'res', v: '  Nodes online: 3/3  |  Consistency Check: PASS' },
    { t: 'res', v: '  Pick a command template to begin interaction.' }
  ]);
}

function renderCmdList() {
  const container = document.getElementById('cmd-list');
  container.innerHTML = '';
  DB_CONFIG[currentDB].commands.forEach(cmd => {
    const btn = document.createElement('button');
    btn.className = 'cmd-item';
    btn.innerHTML = `<span>${cmd.tag}</span>${cmd.label}`;
    btn.onclick = (e) => {
      document.querySelectorAll('.cmd-item').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      runStep(cmd.key);
    };
    container.appendChild(btn);
  });
}

function runStep(key) {
  if (RESPONSES[key]) enqueueTerminal(RESPONSES[key]);
}

function enqueueTerminal(steps) {
  steps.forEach(s => terminalQueue.push(s));
  if (!isTyping) typeOut();
}

async function typeOut() {
  if (terminalQueue.length === 0) {
    isTyping = false;
    return;
  }

  isTyping = true;
  const step = terminalQueue.shift();
  const body = document.getElementById('terminal-body');

  if (step.t === 'pause') {
    await new Promise(r => setTimeout(r, step.v));
    typeOut();
    return;
  }

  if (step.t === 'pipeline') {
    animatePipeline(step.v);
    typeOut();
    return;
  }

  const div = document.createElement('div');
  div.className = 'term-line';

  if (step.t === 'cmd') {
    const pr = document.createElement('span');
    pr.className = 'prompt';
    pr.innerText = DB_CONFIG[currentDB].prompt + ' ';
    div.appendChild(pr);

    const textSpan = document.createElement('span');
    textSpan.className = 't-cmd';
    div.appendChild(textSpan);

    // Typewriter effect for command
    for (let char of step.v) {
      textSpan.innerText += char;
      await new Promise(r => setTimeout(r, Math.random() * 20 + 10));
    }
  } else {
    const content = document.createElement('span');
    content.className = `t-${step.t}`;
    content.innerText = step.v;
    div.appendChild(content);
  }

  body.appendChild(div);
  body.scrollTop = body.scrollHeight;

  await new Promise(r => setTimeout(r, typeSpeed));
  typeOut();
}

function handleInput() {
  const inp = document.getElementById('terminal-input');
  const val = inp.value.trim().toLowerCase();
  if (!val) return;

  inp.value = '';
  // Try to match with keys
  const match = DB_CONFIG[currentDB].commands.find(c =>
    val.includes(c.key) || val.includes(c.tag.toLowerCase())
  );

  if (match) {
    runStep(match.key);
  } else {
    enqueueTerminal([
      { t: 'cmd', v: val },
      { t: 'err', v: '  ✗ Command unknown. Please use the sidebar library.' }
    ]);
  }
}

function animatePipeline(op) {
  const steps = op === 'write' ? [1, 2, 3, 4, 5, 6] : [1, 2, 3];
  document.querySelectorAll('.step').forEach(s => s.classList.remove('active'));

  steps.forEach((s, i) => {
    setTimeout(() => {
      document.getElementById(`ps${s}`).classList.add('active');
    }, i * 150);
  });
}

function clearTerminal() {
  document.getElementById('terminal-body').innerHTML = '';
  terminalQueue = [];
}

function setSpeed(s) {
  typeSpeed = s;
  document.querySelectorAll('.speed-btn').forEach(b => b.classList.remove('active'));
  event.target.classList.add('active');
}
