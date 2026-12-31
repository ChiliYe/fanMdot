import PixiCanvas from "./PixiCanvas";
import "./App.css";

function App() {
  return (
    <main className="app">
      <header className="app-header">
        <span className="eyebrow">REACT + PIXIJS</span>
        <h1>fanMdot</h1>
        <p>Vattir 框架已接入，PixiJS 画布已就绪。</p>
      </header>
      <PixiCanvas />
    </main>
  );
}

export default App;
