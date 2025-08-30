import {
  Track,
  type InputState,
  type Easing,
  type Trait,
} from "@sv/elements/track";

export class DrawerTrack extends Track {
  public override traits: Trait[] = [
    {
      id: "drawer",
      input(track: DrawerTrack, inputState: InputState) {
        if (track.grabbing || track.target) return;
        if (track.deltaVelocity.y >= 0) return;

        const vel = Math.round(track.velocity[track.currentAxis] * 10) / 10;
        const power = Math.round(vel / 15);

        if (power < 0) {
          track.minimize();
        } else if (power > 0) {
          track.open();
        } else {
          if (track.position.y > 400) {
            track.open();
          } else if (track.position.y > 40) {
            track.minimize();
          } else {
            track.close();
          }
        }
      },
    },
  ];

  override transitionTime = 350;
  override drag = 0.98;

  constructor() {
    super();
    this.vertical = true;
  }

  open(ease: Easing = "linear") {
    this.acceleration.mul(0.25);
    this.inputForce.mul(0.125);
    this.setTarget(this.getToItemPosition(1), ease);
  }

  minimize(ease: Easing = "linear") {
    const height = 200;

    this.acceleration.mul(0.25);
    this.inputForce.mul(0.125);
    this.setTarget([0, height], ease);
  }

  close(ease: Easing = "linear") {
    this.acceleration.mul(0.25);
    this.inputForce.mul(0.125);
    this.setTarget([0, 30], ease);
  }

  override connectedCallback(): void {
    super.connectedCallback();
    setTimeout(() => {
      this.open();
    }, 1000);
  }
}

customElements.define("drawer-track", DrawerTrack);
