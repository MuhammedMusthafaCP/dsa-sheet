import roadmap from "../data/roadmap.json";
import Roadmap, { type Topic } from "./Roadmap";

export default function Home() {
  return (
    <main className="wrap">
      <Roadmap topics={roadmap as Topic[]} />
    </main>
  );
}
