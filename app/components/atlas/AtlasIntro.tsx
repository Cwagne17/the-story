import { Button } from "../ui/Button";
export function AtlasIntro({ visible, onExplore }: { visible: boolean; onExplore: () => void }) {
  return (
    <div className={`atlas-intro ${visible ? "is-visible" : ""}`} inert={!visible}>
      <div className="atlas-intro__content">
        <div className="eyebrow">The Story</div>
        <h1>Explore the World<br />of Scripture</h1>
        <p>66 books. Thousands of years.<br />One unfolding story.</p>
        <Button className="atlas-intro__prompt" type="button" onClick={onExplore}>Explore the map</Button>
      </div>
    </div>
  );
}
