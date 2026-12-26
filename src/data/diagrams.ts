export interface DiagramNode {
  id: string;
  label: string;
  sublabel?: string;
  x: number; // center X in 720x340 coordinate space
  y: number; // center Y in 720x340 coordinate space
  w: number;
  h: number;
  shape?: 'box' | 'circle';
}

export interface DiagramEdge {
  from: string;
  to: string;
  dashed?: boolean;
  label?: string;
}

export interface ProjectDiagram {
  projectId: string;
  title: string;
  nodes: DiagramNode[];
  edges: DiagramEdge[];
}

// Each diagram uses strictly the components already shown in that project card's illustration.
// Edit coordinates, labels, or edges here anytime to adjust any sketch.
export const PROJECT_DIAGRAMS: Record<string, ProjectDiagram> = {
  'threat-detection': {
    projectId: 'threat-detection',
    title: 'AI Threat Detection Engine',
    nodes: [
      { id: 'traffic', label: 'Live Traffic Classifier', x: 140, y: 170, w: 178, h: 66 },
      { id: 'iso', label: 'Isolation F.', x: 520, y: 76, w: 164, h: 58 },
      { id: 'rf', label: 'Random F.', x: 520, y: 170, w: 164, h: 58 },
      { id: 'xgb', label: 'XGBoost', x: 520, y: 264, w: 164, h: 58 },
    ],
    edges: [
      { from: 'traffic', to: 'iso' },
      { from: 'traffic', to: 'rf' },
      { from: 'traffic', to: 'xgb' },
    ],
  },
  'web-summarizer': {
    projectId: 'web-summarizer',
    title: 'AI Web Page Summarizer',
    nodes: [
      { id: 'page', label: 'Web Page', sublabel: 'summarize.anandram.me', x: 126, y: 170, w: 172, h: 72 },
      { id: 'btn', label: 'Summarize', x: 360, y: 170, w: 144, h: 60 },
      { id: 'out', label: 'Key takeaways', sublabel: '3 pts', x: 590, y: 170, w: 176, h: 72 },
    ],
    edges: [
      { from: 'page', to: 'btn' },
      { from: 'btn', to: 'out' },
    ],
  },
  'soc-lab': {
    projectId: 'soc-lab',
    title: 'SOC Automation Lab',
    nodes: [
      { id: 'siem', label: 'SIEM', sublabel: 'Alert', x: 126, y: 102, w: 148, h: 68 },
      { id: 'enrich', label: 'Enrich', sublabel: 'Threat IP', x: 360, y: 102, w: 148, h: 68 },
      { id: 'contain', label: 'Contain', sublabel: 'Block Rule', x: 594, y: 102, w: 148, h: 68 },
      { id: 'ticket', label: 'Ticket', sublabel: 'Auto-Log', x: 360, y: 242, w: 148, h: 68 },
      { id: 'notify', label: 'Notify', sublabel: 'On-Call', x: 126, y: 242, w: 148, h: 68 },
    ],
    edges: [
      { from: 'siem', to: 'enrich' },
      { from: 'enrich', to: 'contain' },
      { from: 'contain', to: 'ticket' },
      { from: 'ticket', to: 'notify' },
    ],
  },
  'k3s-platform': {
    projectId: 'k3s-platform',
    title: 'K3s AI Agent Platform',
    nodes: [
      { id: 'cp1', label: 'CP-01', x: 256, y: 82, w: 118, h: 52 },
      { id: 'cp2', label: 'CP-02', x: 464, y: 82, w: 118, h: 52 },
      { id: 'w1', label: 'w1', x: 76, y: 224, w: 50, h: 50, shape: 'circle' },
      { id: 'w2', label: 'w2', x: 158, y: 266, w: 50, h: 50, shape: 'circle' },
      { id: 'w3', label: 'w3', x: 240, y: 224, w: 50, h: 50, shape: 'circle' },
      { id: 'w4', label: 'w4', x: 322, y: 266, w: 50, h: 50, shape: 'circle' },
      { id: 'w5', label: 'w5', x: 400, y: 224, w: 50, h: 50, shape: 'circle' },
      { id: 'w6', label: 'w6', x: 482, y: 266, w: 50, h: 50, shape: 'circle' },
      { id: 'w7', label: 'w7', x: 564, y: 224, w: 50, h: 50, shape: 'circle' },
      { id: 'w8', label: 'w8', x: 646, y: 266, w: 50, h: 50, shape: 'circle' },
    ],
    edges: [
      { from: 'cp1', to: 'w1' },
      { from: 'cp1', to: 'w2' },
      { from: 'cp1', to: 'w3' },
      { from: 'cp1', to: 'w4' },
      { from: 'cp2', to: 'w5' },
      { from: 'cp2', to: 'w6' },
      { from: 'cp2', to: 'w7' },
      { from: 'cp2', to: 'w8' },
    ],
  },
  'tor-unveil': {
    projectId: 'tor-unveil',
    title: 'TOR-UNVEIL',
    nodes: [
      { id: 'client', label: 'Client', x: 76, y: 170, w: 66, h: 66, shape: 'circle' },
      { id: 'guard', label: 'Guard', x: 222, y: 112, w: 66, h: 66, shape: 'circle' },
      { id: 'relay', label: 'Relay', x: 360, y: 218, w: 66, h: 66, shape: 'circle' },
      { id: 'exit', label: 'Exit', x: 504, y: 122, w: 66, h: 66, shape: 'circle' },
      { id: 'target', label: 'Target', x: 642, y: 176, w: 66, h: 66, shape: 'circle' },
    ],
    edges: [
      { from: 'client', to: 'guard', dashed: true },
      { from: 'guard', to: 'relay', dashed: true },
      { from: 'relay', to: 'exit', dashed: true },
      { from: 'exit', to: 'target', dashed: true },
    ],
  },
  'aws-ir': {
    projectId: 'aws-ir',
    title: 'AWS Security Incident Response Automation',
    nodes: [
      { id: 'gd', label: 'GuardDuty', x: 102, y: 170, w: 132, h: 62 },
      { id: 'eb', label: 'EventBridge', x: 274, y: 170, w: 136, h: 62 },
      { id: 'lambda', label: 'Lambda', x: 438, y: 170, w: 118, h: 62 },
      { id: 'iso', label: 'Isolate', x: 616, y: 102, w: 128, h: 58 },
      { id: 'sns', label: 'SNS Alert', x: 616, y: 238, w: 128, h: 58 },
    ],
    edges: [
      { from: 'gd', to: 'eb' },
      { from: 'eb', to: 'lambda' },
      { from: 'lambda', to: 'iso' },
      { from: 'lambda', to: 'sns' },
    ],
  },
  'blue-green': {
    projectId: 'blue-green',
    title: 'Advanced Blue-Green Deployments',
    nodes: [
      { id: 'alb', label: 'ALB Traffic Split', x: 138, y: 170, w: 168, h: 66 },
      { id: 'blue', label: 'Blue · v1.4', x: 392, y: 102, w: 148, h: 60 },
      { id: 'green', label: 'Green · v1.5', x: 392, y: 238, w: 148, h: 60 },
      { id: 'rb', label: 'Auto-rollback', x: 610, y: 170, w: 142, h: 60 },
    ],
    edges: [
      { from: 'alb', to: 'blue' },
      { from: 'alb', to: 'green' },
      { from: 'green', to: 'rb', dashed: true },
    ],
  },
  'enterprise-net': {
    projectId: 'enterprise-net',
    title: 'Enterprise Secure Network Architecture',
    nodes: [
      { id: 'edge', label: 'EDGE / WAF', x: 360, y: 66, w: 164, h: 54 },
      { id: 'dmza', label: 'DMZ-A', x: 222, y: 166, w: 132, h: 54 },
      { id: 'dmzb', label: 'DMZ-B', x: 498, y: 166, w: 132, h: 54 },
      { id: 'app', label: 'VLAN App', x: 154, y: 274, w: 132, h: 54 },
      { id: 'db', label: 'Core DB', x: 360, y: 274, w: 132, h: 54 },
      { id: 'vault', label: 'Vault', x: 566, y: 274, w: 132, h: 54 },
    ],
    edges: [
      { from: 'edge', to: 'dmza' },
      { from: 'edge', to: 'dmzb' },
      { from: 'dmza', to: 'app' },
      { from: 'dmza', to: 'db' },
      { from: 'dmzb', to: 'db' },
      { from: 'dmzb', to: 'vault' },
    ],
  },
};
