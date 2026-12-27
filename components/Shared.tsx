import { ViewTransition, type ReactNode } from "react";

/** Put this on a link between Home and a project's page to play the motion. Every other link changes the page as usual. */
export const PROJECT_MOTION = ["project"];

/** The same, for a card in the row of all projects. Only the picture of the card that was pressed grows. */
export const CARD_MOTION = [...PROJECT_MOTION, "card"];

const onlyForProjects = (name: string) => ({ project: name, default: "none" });

/** A part of a project that both pages show. It glides to its new place.
    `look` is "cover" when a small picture on Home grows into the demo. */
export function Shared({ id, part, look = part, children }: { id: string; part: "name" | "kind" | "summary" | "stage"; look?: string; children: ReactNode }) {
  const share = { ...onlyForProjects(`shared shared-${look}`), card: "shared-cover" };
  return <ViewTransition name={`${id}-${part}`} share={share} default="none">{children}</ViewTransition>;
}

/** The picture of a card in the row of all projects. Once its card is `pressed` it grows into the demo. The others stay still. */
export function CardPicture({ id, pressed, children }: { id: string; pressed: boolean; children: ReactNode }) {
  return <ViewTransition name={`${id}-stage`} share={pressed ? { card: "shared shared-cover", default: "none" } : "none"} default="none">{children}</ViewTransition>;
}

/** Everything else on the page. The old page fades away over the new one. */
export function PageFade({ children }: { children: ReactNode }) {
  return <ViewTransition enter={onlyForProjects("page-in")} exit={onlyForProjects("page-out")} default="none">{children}</ViewTransition>;
}
