import Image from "next/image";
import type { Project } from "@/lib/content";
import { publicFile } from "@/lib/site";
import { Bus } from "./demos/Bus";
import { Matching } from "./demos/Matching";
import { Monitor } from "./demos/Monitor";
import { Pipeline } from "./demos/Pipeline";
import { Shapes } from "./demos/Shapes";
import { Swipe } from "./demos/Swipe";
import { Shared } from "./Shared";

function Content({ project: { demo, image } }: { project: Project }) {
  switch (demo) {
    case "swipe": return <Swipe />;
    case "matching": return <Matching />;
    case "pipeline": return <Pipeline />;
    case "shapes": return <Shapes />;
    case "bus": return <Bus />;
    case "monitor": return <Monitor />;
    default: return image && <Image className="picture" src={publicFile(image.src)} alt={image.alt} width={1280} height={800} />;
  }
}

/** The working demo of a project, or its picture. Nothing when it has neither. */
export function Demo({ project, look }: { project: Project; look?: "cover" }) {
  if (!project.demo && !project.image) return null;
  return (
    <Shared id={project.id} part="stage" look={look}>
      <div className={`stage ${project.demo ?? "still"}-stage`}><Content project={project} /></div>
    </Shared>
  );
}

/** Where the demo stands and which side the lamp lights. */
export const sceneSide = (project: Project, i: number) =>
  !project.demo && !project.image ? "words-only" : project.demo === "pipeline" ? "wide" : i % 2 ? "left" : "right";
export const sceneLamp = { right: 4, left: 1, wide: 4, "words-only": 4 };
