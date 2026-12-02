import { useState } from "react";
import {
  Search, Smartphone, Bot, ScanSearch, BookOpen,
  ShieldCheck, GitCompareArrows, ExternalLink,
  Cpu, Sparkles, CheckCircle2, LoaderCircle
} from "lucide-react";

const agents = [
  {name:"Search Agent", role:"Searching Japanese stores", icon:ScanSearch},
  {name:"Reader Agent", role:"Reading product information", icon:BookOpen},
  {name:"Quality Agent", role:"Checking quality and risks", icon:ShieldCheck},
  {name:"Comparison Agent", role:"Comparing the best prices", icon:GitCompareArrows}
];

const stores = [
  "IOSYS", "Janpara", "Mercari", "Yahoo Auctions", "GEO"
];

export default function App() {
  const [model,setModel] = useState("iPhone 15");
  const [budget,setBudget] = useState("80000");
  const [condition,setCondition] = useState("Any");
  const [loading,setLoading] = useState(false);
  const [results,setResults] = useState(null);
  const [error,setError] = useState("");
  const [active,setActive] = useState(-1);

  async function searchPhones(e) {
    e.preventDefault();
    setLoading(true);
    setResults(null);
    setError("");
    setActive(0);

    try {
      const response = await fetch("http://localhost:5000/api/search",{
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({model,budget,condition})
      });

      const data = await response.json();
      if(!response.ok) throw new Error(data.error || "Search failed");

      setResults(data);
      setActive(4);
    } catch(err) {
      setError(err.message);
      setActive(-1);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon"><Smartphone size={25}/></div>
          <div>
            <h2>JapanHunter</h2>
            <span>AI INTELLIGENCE</span>
          </div>
        </div>

        <div className="side-label">WORKSPACE</div>
        <div className="nav active"><ScanSearch size={19}/> Product Search</div>
        <div className="nav"><Bot size={19}/> AI Agents</div>
        <div className="nav"><GitCompareArrows size={19}/> Comparisons</div>

        <div className="sidebar-bottom">
          <div className="local-card">
            <Cpu size={20}/>
            <div>
              <strong>Local AI</strong>
              <span>Ollama connected locally</span>
            </div>
            <span className="green-dot"/>
          </div>
          <p>JAPAN IPHONE HUNTER<br/>Version 1.0.0</p>
        </div>
      </aside>

      <main className="main">
        <header>
          <div>
            <span className="eyebrow">AI-POWERED SHOPPING</span>
            <h1>Find your next iPhone.</h1>
            <p>Four intelligent agents. Japanese marketplaces. One smart decision.</p>
          </div>
          <div className="status"><span/> SYSTEM ONLINE</div>
        </header>

        <section className="hero">
          <div>
            <span className="hero-tag"><Sparkles size={14}/> SMART MARKETPLACE SEARCH</span>
            <h2>Discover the best<br/>iPhone deals in Japan.</h2>
            <p>Let your AI team search, read, analyze and compare<br/>Japanese iPhone listings for you.</p>
          </div>
          <div className="hero-phone"><Smartphone size={112} strokeWidth={1}/></div>
        </section>

        <section className="search-panel">
          <div className="section-heading">
            <div>
              <span className="eyebrow">SEARCH CONFIGURATION</span>
              <h2>What are you looking for?</h2>
            </div>
            <span className="step">01 / SEARCH</span>
          </div>

          <form onSubmit={searchPhones}>
            <div className="fields">
              <label>
                iPhone Model
                <select value={model} onChange={e=>setModel(e.target.value)}>
                  {["iPhone 17 Pro","iPhone 17","iPhone 16 Pro Max","iPhone 16 Pro","iPhone 16","iPhone 15 Pro Max","iPhone 15 Pro","iPhone 15","iPhone 14 Pro","iPhone 14","iPhone 13","iPhone 12"].map(x=><option key={x}>{x}</option>)}
                </select>
              </label>
              <label>
                Maximum Budget (JPY)
                <input type="number" value={budget} onChange={e=>setBudget(e.target.value)} min="1" required/>
              </label>
              <label>
                Phone Condition
                <select value={condition} onChange={e=>setCondition(e.target.value)}>
                  <option>Any</option>
                  <option>New</option>
                  <option>Like New</option>
                  <option>Used</option>
                </select>
              </label>
            </div>
            <button className="search-btn" disabled={loading}>
              {loading?<LoaderCircle className="spin"/>:<Search size={19}/>}
              {loading?"Agents are working...":"Start AI Search"}
            </button>
          </form>
        </section>

        <section className="agents-section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">YOUR INTELLIGENT TEAM</span>
              <h2>Meet your four agents</h2>
            </div>
            <span className="agent-count">04 AGENTS</span>
          </div>
          <div className="agent-grid">
            {agents.map((agent,i)=>{
              const Icon=agent.icon;
              const done=active>i;
              const working=active===i && loading;
              return <div className={`agent-card ${done?"done":""} ${working?"working":""}`} key={agent.name}>
                <div className="agent-top">
                  <div className="agent-icon"><Icon size={22}/></div>
                  {done?<CheckCircle2 className="check"/>:working?<LoaderCircle className="spin"/>:<span className="agent-number">0{i+1}</span>}
                </div>
                <h3>{agent.name}</h3>
                <p>{agent.role}</p>
                <span className="agent-status">{done?"COMPLETED":working?"PROCESSING":"WAITING"}</span>
              </div>
            })}
          </div>
        </section>

        {loading && <div className="working-note"><LoaderCircle className="spin"/> Your AI team is researching Japanese marketplaces. This may take a little while.</div>}
        {error && <div className="error">{error}<p>Check that Ollama is running and llama3.2:1b is installed.</p></div>}

        {results && <>
          <section className="results">
            <div className="section-heading">
              <div><span className="eyebrow">RESEARCH REPORT</span><h2>Search results</h2></div>
              <span className="agent-count">{results.products.length} LISTINGS FOUND</span>
            </div>

            <div className="summary">
              <Sparkles size={21}/>
              <div><strong>AI Recommendation</strong><p>{results.comparison}</p></div>
            </div>

            <div className="product-list">
              {results.products.map((p,i)=><article className="product" key={i}>
                <div className="product-icon"><Smartphone size={30}/></div>
                <div className="product-info">
                  <span className="store">{p.store}</span>
                  <h3>{p.title}</h3>
                  <p>{p.description || "Check the original listing for full details."}</p>
                  <span className="product-price">{p.price || "Price not detected"}</span>
                </div>
                <a href={p.url} target="_blank" rel="noreferrer" className="visit">View Listing <ExternalLink size={15}/></a>
              </article>)}
            </div>
          </section>

          <section className="report">
            <h2>Agent Analysis</h2>
            {results.analysis.map((a,i)=><div className="analysis-item" key={i}>
              <strong>{agents[i+1]?.name || "AI Agent"}</strong>
              <p>{a}</p>
            </div>)}
          </section>
        </>}

        <footer>
          <span>JAPAN IPHONE HUNTER AI</span>
          <span>Powered by Ollama · Built with React & Node.js</span>
        </footer>
      </main>
    </div>
  );
}
