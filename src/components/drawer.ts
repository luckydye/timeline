import {
  Track,
  type InputState,
  type Easing,
  type Trait,
} from "@sv/elements/track";
import type { PropertyValues } from "lit";

export class DrawerTrack extends Track {
  public override traits: Trait[] = [
    {
      id: "drawer",
      input(track: DrawerTrack, inputState: InputState) {
        const openThresholdFixed = window.innerHeight / 2;
        const openThreshold = window.innerHeight - openThresholdFixed;

        if (track.position.y > openThreshold && !track.isOpen) {
          track.setOpen(true);
        }
        if (track.position.y < openThreshold && track.isOpen) {
          track.setOpen(false);
        }

        if (track.grabbing || track.interacting || track.target) return;
        if (track.deltaVelocity.y >= 0) return;

        const vel = Math.round(track.velocity[track.currentAxis] * 10) / 10;
        const power = Math.round(vel / 15);

        if (power < 0) {
          track.minimize();
          track.dispatchEvent(new Event("minimize", { bubbles: true }));
        } else if (power > 0) {
          track.open();
          track.dispatchEvent(new Event("open", { bubbles: true }));
        } else {
          if (track.position.y > 400) {
            track.open();
            track.dispatchEvent(new Event("open", { bubbles: true }));
          } else if (track.position.y > 40) {
            track.minimize();
            track.dispatchEvent(new Event("minimize", { bubbles: true }));
          } else {
            track.collapse();
            track.dispatchEvent(new Event("collapse", { bubbles: true }));
          }
        }
      },
    },
  ];

  override transitionTime = 350;
  override drag = 0.98;

  isOpen = false;
  scrollContainer?: HTMLElement | null;

  constructor() {
    super();

    let clickTarget = null;

    this.addEventListener("pointerdown", (e) => {
      clickTarget = e.target;
    });

    this.addEventListener("click", (e) => {
      if (!this.isOpen) {
        this.open();
      }
    });

    this.vertical = true;
    this.overflow = "ignore";

    // ignore wheel interactions with the track
    this.removeEventListener("wheel", this.onWheel, { passive: false });

    this.addEventListener("move", (e) => {
      if (clickTarget?.closest("[class*='overflow-y']")) e.preventDefault();
    });
  }

  protected override firstUpdated(_changedProperties: PropertyValues): void {
    if (window.innerWidth > 768) {
      this.open();
    }
  }

  setOpen(value: boolean) {
    this.isOpen = value;

    // dely event to prevent jank
    if (value === true) {
      this.dispatchEvent(new Event("open", { bubbles: true }));
    } else {
      this.dispatchEvent(new Event("minimize", { bubbles: true }));
    }
  }

  open(ease: Easing = "linear") {
    this.scrollContainer = this.querySelector("[data-scroll-container]");
    this.acceleration.mul(0.25);
    this.inputForce.mul(0.125);
    this.setTarget([0, window.innerHeight - 32 - 100], ease);
  }

  minimize(ease: Easing = "linear") {
    const height = 200;

    this.acceleration.mul(0.25);
    this.inputForce.mul(0.125);
    this.setTarget([0, height], ease);
  }

  collapse(ease: Easing = "linear") {
    this.acceleration.mul(0.25);
    this.inputForce.mul(0.125);
    this.setTarget([0, 10], ease);
  }
}

customElements.define("drawer-track", DrawerTrack);
