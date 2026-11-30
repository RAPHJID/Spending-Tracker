import {
  testFinance,
  resetTestDatabase,
}from "./services/testFinance";
// } from "./services/testFinance";

function App() {
  return (
    <main style={{ padding: "30px" }}>
      <h1>Margin</h1>

      <p>Financial Engine Testing</p>

      <button onClick={testFinance}>
        Run Financial Test
      </button>

      <button
        onClick={resetTestDatabase}
        style={{ marginLeft: "10px" }}
      >
        Reset Test Database
      </button>
    </main>
  );
}

export default App;