# Distributed Databases Explorer 🌐

An interactive educational platform designed to explore the core concepts of distributed database systems, focusing on the **CAP Theorem** and practical **Terminal Simulations**.

## 🚀 Key Features

### 1. Interactive CAP Explorer
- **Visualize the Trade-offs:** An interactive triangle representing Consistency, Availability, and Partition Tolerance.
- **Deep Dives:** Click on vertices or zones to understand how real-world systems (PostgreSQL, Cassandra, DynamoDB, etc.) navigate these trade-offs.
- **Profile Spectrum:** View the "strength" of each property for different system architectures.

### 2. Live Terminal Simulator
- **Multi-Engine Support:** Switch between **Amazon DynamoDB** (KV/Document) and **Apache Cassandra** (Wide-column).
- **Execution Pipeline:** Watch the step-by-step internal process (Hashing, Routing, Replication) for every command.
- **Query Library:** Pre-built templates for common operations like `PUT ITEM`, `QUERY`, `SCAN`, and `CQL SELECT`.
- **Dynamic Metrics:** Live feedback on Latency, Replication factors, and Consistency levels.

## 🛠️ Technology Stack
- **HTML5 & CSS3:** Custom design system without external frameworks.
- **Vanilla JavaScript:** Clean, modular logic for interactive simulations.
- **Modern Typography:** Featuring *JetBrains Mono*, *Inter*, and *Playfair Display*.
- **Rich Aesthetics:** CRT scanline overlays, glassmorphism, and smooth SVG animations.

## 📦 Project Structure
```bash
.
├── index.html          # Main entry point & navigation
├── index.css           # Global design system & CRT effects
├── cap-view.css        # CAP Triangle specific styling
├── terminal-view.css   # Terminal & Dashboard styling
├── script.js           # Core application logic
└── README.md           # This file
```

## 🏁 How to Run
Simply open the `index.html` file in any modern web browser. No installation or server required!

---
*Created for Software Engineering & Distributed Systems presentation.*
