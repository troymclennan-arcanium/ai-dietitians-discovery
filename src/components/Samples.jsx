// Representative applications of the two expressions, built from the guide's own sample text and values.
// Headings and button text are the guide's. Body lines and figures are plainly marked as samples so no one reads them as real.
// Pure presentation: no script is needed. Every colour is one of the ten in the guide. Status is said in words.
export function Handout() {
  return (
    <figure className="smp smp-ind" aria-label="Sample: a practice handout in the Independent expression">
      <div className="sheet ind">
        <div className="mk"><span className="wm">AI <b>Dietitians</b></span><span className="pg">Sample handout</span></div>
        <h5>Your next appointment</h5>
        <p className="body">Date and time appear here. Bring any notes you would like to talk through.</p>
        <div className="tip"><b>What happens next</b><span>Your dietitian will go over your plan and answer your questions.</span></div>
        <div className="acts"><span className="btn p">Bring your questions</span><span className="btn s">Review your plan</span></div>
        <span className="coral" aria-hidden="true" />
        <p className="sig">Dietitians in the loop. <i>Always.</i></p>
      </div>
      <figcaption>In a practice handout</figcaption>
    </figure>
  );
}
export function Deck() {
  return (
    <figure className="smp smp-cor" aria-label="Sample: a leadership presentation in the Corporate expression">
      <div className="deck">
        <div className="slide cover">
          <div className="mk"><span className="wm">AI <b>Dietitians</b></span><span className="loop" aria-hidden="true" /></div>
          <h5>Dietitians in the loop. <i>Always.</i></h5>
          <div className="acts"><span className="btn p">Practice overview</span><span className="btn s">View the evidence</span></div>
        </div>
        <div className="slide detail">
          <div className="lab">Evidence summary (sample figures)</div>
          <div className="row"><span>Review needed</span><b>3</b></div>
          <div className="row"><span>Up to date</span><b>12</b></div>
          <div className="plum"><span>Feature panel</span> A section divider or product demonstration on Deep Plum.</div>
        </div>
      </div>
      <figcaption>In a leadership presentation</figcaption>
    </figure>
  );
}
