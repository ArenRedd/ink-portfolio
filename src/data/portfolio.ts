export interface InkColorOption {
  id: string;
  name: string;
  hex: string;
  poolTint: string;
}

export interface ProcessStep {
  number: string;
  title: string;
  line: string;
  icon: 'talk' | 'sketch' | 'build' | 'launch';
}

export interface ProjectItem {
  id: string;
  index: string;
  name: string;
  line: string;
  link: string;
  linkLabel: 'GitHub' | 'Live website';
  demo: boolean;
  tiltDeg: number;
  summary: string;
  thumbnail?: string;
  thumbnailAlt?: string;
}

export const PROPS_ASSETS = {
  pen: '/src/assets/props/pen.png',
  cap: '/src/assets/props/cap.png',
  bottle: '/src/assets/props/bottle.png',
  seal: '/src/assets/props/seal.png',
} as const;

// Measured directly from the transparent PNG cutouts in src/assets/props/points.json
export const PROPS_POINTS = {
  pen: {
    width: 847,
    height: 855,
    nibX: 7.3,
    nibY: 847.9,
    nibNormX: 0.0086,
    nibNormY: 0.9917,
    axisAngleDeg: 44.6,
  },
  cap: {
    width: 600,
    height: 567,
  },
  bottle: {
    width: 531,
    height: 600,
    mouthNormCx: 0.5038,
    mouthNormCy: 0.24,
    mouthNormRx: 0.1987,
    mouthNormRy: 0.0867,
  },
  seal: {
    width: 292,
    height: 300,
  },
} as const;

export const INK_PALETTE: InkColorOption[] = [
  {
    id: 'midnight',
    name: 'Midnight blue-black',
    hex: '#14233C',
    poolTint: '#0e192c',
  },
  {
    id: 'cobalt',
    name: 'Cobalt',
    hex: '#2343C4',
    poolTint: '#162f94',
  },
  {
    id: 'tomato',
    name: 'Vermilion',
    hex: '#D4462A',
    poolTint: '#9d2d18',
  },
  {
    id: 'emerald',
    name: 'Emerald',
    hex: '#1F6F54',
    poolTint: '#124a37',
  },
];

export const ME = {
  name: 'anandram',
  fullName: 'Anandram Mohan',
  wordmark: 'anandram.',
  role: 'Cloud & Cybersecurity Engineer',
  headlineLead: 'I build cloud platforms that',
  headlineItalic: 'scale',
  headlineEnd: 'and security that keeps up.',
  subline:
    "Cloud engineer with a hacker's curiosity. I design secure infrastructure, automate the repetitive stuff, and build intelligent systems that make life easier.",
  aboutHeading: 'Part engineer, part hacker, endlessly curious.',
  about:
    "I'm Anandram Mohan, a cybersecurity student, cloud engineer, and founder of Arifa Cyber Corps. I spend my time building secure cloud platforms, experimenting with AI, and turning complex infrastructure into simpler, automated systems. When I'm curious about how something works, I usually end up building it myself.",
  email: 'hello@anandram.me',
  instagram: '@aren_redd',
  instagramUrl: 'https://instagram.com/aren_redd',
  linkedin: 'Anandram Mohan',
  linkedinUrl: 'https://www.linkedin.com/search/results/all/?keywords=Anandram%20Mohan',
  github: '@ArenRedd',
  githubUrl: 'https://github.com/ArenRedd',
  blog: 'arenredd.github.io',
  blogUrl: 'https://arenredd.github.io',
};

export const SKILLS: string[] = [
  'Cloud Architecture',
  'Cybersecurity',
  'Platform Engineering',
  'DevOps & CI/CD',
  'Infrastructure Automation',
  'AI & Intelligent Systems',
  'Site Reliability Engineering',
];

export const STEPS: ProcessStep[] = [
  {
    number: '1',
    title: 'Explore',
    line: 'Understand the problem, question assumptions, and uncover what matters.',
    icon: 'talk',
  },
  {
    number: '2',
    title: 'Architect',
    line: 'Design for security, scalability, and simplicity from day one.',
    icon: 'sketch',
  },
  {
    number: '3',
    title: 'Build',
    line: 'Write code, automate workflows, and bring ideas to life.',
    icon: 'build',
  },
  {
    number: '4',
    title: 'Evolve',
    line: 'Deploy, monitor, learn, and continuously improve.',
    icon: 'launch',
  },
];

// Swap any demo card later by replacing its visual with a screenshot in /src/assets/work/
// and setting demo: false.
export const WORK: ProjectItem[] = [
  {
    id: 'threat-detection',
    index: '01',
    name: 'AI Threat Detection Engine',
    line: 'An AI-powered engine that detects malicious web traffic in real time using three machine learning models.',
    link: 'https://github.com/ArenRedd',
    linkLabel: 'GitHub',
    demo: true,
    tiltDeg: -1.6,
    summary:
      'Ensemble scoring pipeline combining Isolation Forest, Random Forest, and gradient boosting to classify anomalous HTTP requests with low false positives.',
    thumbnail: '/assets/aistudio/Three_Filters_Shield_Streaming_Web_Traffic-1_0b14cb61.png',
    thumbnailAlt:
      'Hand-drawn ink diagram of three parallel filters separating suspicious red web traffic from normal traffic before reaching a shield',
  },
  {
    id: 'web-summarizer',
    index: '02',
    name: 'AI Web Page Summarizer',
    line: 'Turns lengthy web pages into concise, meaningful summaries using generative AI.',
    link: 'https://summarize.anandram.me/',
    linkLabel: 'Live website',
    demo: false,
    tiltDeg: 1.2,
    summary:
      'Clean web application at summarize.anandram.me that extracts readable content and condenses long articles into crisp key takeaways.',
  },
  {
    id: 'soc-lab',
    index: '03',
    name: 'SOC Automation Lab',
    line: 'A security operations lab that connects threat detection, automated response, and incident management.',
    link: 'https://github.com/ArenRedd',
    linkLabel: 'GitHub',
    demo: true,
    tiltDeg: 1.1,
    summary:
      'Hands-on SOC pipeline linking alert ingestion, automated enrichment playbooks, containment actions, and ticket escalation.',
    thumbnail: '/assets/aistudio/Clockwise_security_symbol_loop_c2ef8cec.png',
    thumbnailAlt:
      'Hand-drawn ink cycle showing a red alert signal flowing through a magnifying glass, automation gear, shield, and incident ticket',
  },
  {
    id: 'k3s-platform',
    index: '04',
    name: 'K3s AI Agent Platform',
    line: 'A private, ten-node Kubernetes cluster built to run and monitor autonomous AI agents securely.',
    link: 'https://github.com/ArenRedd',
    linkLabel: 'GitHub',
    demo: true,
    tiltDeg: -1.4,
    summary:
      'Hardened ten-node K3s cluster with isolated namespaces, RBAC policies, resource quotas, and live observability across agent workloads.',
    thumbnail: '/assets/aistudio/Ten_linked_robot_servers_under_lock-5_0532ad50.png',
    thumbnailAlt:
      'Hand-drawn ink illustration of ten linked robot server nodes inside a protective circle guarded by a red padlock',
  },
  {
    id: 'tor-unveil',
    index: '05',
    name: 'TOR-UNVEIL',
    line: 'A cybersecurity research platform exploring network forensics and anonymity within Tor networks.',
    link: 'https://github.com/ArenRedd',
    linkLabel: 'GitHub',
    demo: true,
    tiltDeg: 0.9,
    summary:
      'Research tool mapping relay circuits, traffic correlation patterns, and timing metadata for educational network forensics.',
    thumbnail: '/assets/aistudio/Layered_Onion__Red-Tracked_Path-7_89f846dc.png',
    thumbnailAlt:
      'Hand-drawn ink illustration of a layered onion inspected with a magnifying glass revealing a red-tracked network path through relay nodes',
  },
  {
    id: 'aws-ir',
    index: '06',
    name: 'AWS Security Incident Response Automation',
    line: 'An automated AWS security workflow that responds to threats, contains incidents, and alerts teams.',
    link: 'https://github.com/ArenRedd',
    linkLabel: 'GitHub',
    demo: true,
    tiltDeg: -0.8,
    summary:
      'Event-driven response stack using GuardDuty, EventBridge, and Lambda to isolate compromised resources and notify responders within seconds.',
    thumbnail: '/assets/aistudio/Red_bell_triggers_gear_and_alerts-4_529571f7.png',
    thumbnailAlt:
      'Hand-drawn ink workflow of a ringing red alert bell triggering an automation gear that isolates a server stack and sends an email notification',
  },
  {
    id: 'blue-green',
    index: '07',
    name: 'Advanced Blue-Green Deployments',
    line: 'A deployment pipeline designed for uninterrupted releases with automatic rollback on AWS.',
    link: 'https://github.com/ArenRedd',
    linkLabel: 'GitHub',
    demo: true,
    tiltDeg: 1.5,
    summary:
      'Zero-downtime AWS delivery pipeline with weighted traffic shifting, synthetic health gates, and automatic fallback to the last healthy revision.',
    thumbnail: '/assets/aistudio/Parallel_Servers_with_Rollback_Arrow-6_6dd40f03.png',
    thumbnailAlt:
      'Hand-drawn ink diagram of two parallel server stacks linked by a central switch with a curved red rollback arrow returning to the previous stack',
  },
  {
    id: 'enterprise-net',
    index: '08',
    name: 'Enterprise Secure Network Architecture',
    line: 'A multi-layer enterprise network designed for security, redundancy, and reliable connectivity.',
    link: 'https://github.com/ArenRedd',
    linkLabel: 'GitHub',
    demo: true,
    tiltDeg: -1.1,
    summary:
      'Segmented blueprint spanning edge inspection, redundant DMZ gateways, VLAN-isolated core switching, and least-privilege internal zones.',
    thumbnail: '/assets/aistudio/Layered_network_with_red_firewall-8_6e5f7561.png',
    thumbnailAlt:
      'Hand-drawn ink hierarchy showing a red brick firewall feeding redundant dual routers, cross-linked switches, and six endpoint computers',
  },
];
