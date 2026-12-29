"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent } from "react";
import { flushSync } from "react-dom";
import type { Project } from "@/lib/content";
import { prefersLessMotion } from "@/lib/motion";
import { nearest, startRing } from "@/lib/ring";
import { publicFile } from "@/lib/site";
import { BusPicture } from "./demos/Bus";
import { Fan } from "./demos/Monitor";
import { ShapesPicture } from "./demos/Shapes";
import { CARD_MOTION, CardPicture, PROJECT_MOTION } from "./Shared";

type Card = Pick<Project, "id" | "name" | "demo" | "image" | "card">;

function Picture({ card: { demo, card, image } }: { card: Card }) {
  const src = card ?? image?.src;
  if (src) return <span className="ring-picture"><Image src={publicFile(src)} alt="" fill sizes="440px" draggable={false} /></span>;
  if (demo === "bus") return <span className="ring-picture map"><BusPicture /></span>;
  if (demo === "shapes") return <span className="ring-picture game"><ShapesPicture /></span>;
  if (demo === "monitor") return <span className="ring-picture fan"><Fan /></span>;
  return <span className="ring-picture" />;
}

/** Every project on a curved row that turns as the page scrolls. The open project starts in the middle, so the
    one before it is on the left and the one after it on the right. Swipe, drag and the dashes turn it too. */
export function ProjectRing({ projects, current }: { projects: Card[]; current: string }) {
  const here = projects.findIndex((p) => p.id === current);
  const root = useRef<HTMLElement>(null);
  const ring = useRef<ReturnType<typeof startRing>>(null);
  const [pressed, setPressed] = useState("");

  useEffect(() => {
    if (!root.current) return;
    ring.current = startRing(root.current, here);
    return () => ring.current?.stop();
  }, [here]);

  const place = (i: number) => ({ "--d": nearest(i - here, projects.length) }) as CSSProperties;

  const onKeyDown = (e: KeyboardEvent<HTMLUListElement>) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const links = [...e.currentTarget.querySelectorAll("a")];
    const at = links.indexOf(e.target as HTMLAnchorElement);
    links[(at + step + links.length) % links.length]?.focus({ preventScroll: !prefersLessMotion() });
  };

  // Letting go of a drag on top of a card must not open it
  const onClickCapture = (e: MouseEvent) => {
    if (!ring.current?.wasDragged()) return;
    e.preventDefault();
    e.stopPropagation();
  };

  return (
    <nav className="ring" aria-labelledby="ring-title" ref={root}>
      <div className="ring-pin">
        <div className="wrap ring-top">
          <h2 id="ring-title">All projects</h2>
          <Link className="text-link" href={`/#${current}`} transitionTypes={PROJECT_MOTION}>Back to projects</Link>
        </div>
        <div className="ring-view" onClickCapture={onClickCapture}>
          <ul onKeyDown={onKeyDown}>
            {projects.map((card, i) => {
              const name = <strong className="ring-name">{card.name}</strong>;
              return (
                <li key={card.id} style={place(i)}>
                  {i === here ? (
                    <div className="ring-card" aria-current="page">
                      <Picture card={card} />
                      {name}
                      <span className="ring-here">You are here</span>
                    </div>
                  ) : (
                    <Link className="ring-card" href={`/projects/${card.id}`} transitionTypes={CARD_MOTION} draggable={false} onClick={() => flushSync(() => setPressed(card.id))}>
                      <CardPicture id={card.id} pressed={pressed === card.id}><Picture card={card} /></CardPicture>
                      {name}
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
        {/* For mouse and touch. The keyboard and screen readers have the cards themselves. */}
        <div className="ring-dashes" aria-hidden="true">
          {projects.map((card, i) => <span key={card.id} style={place(i)} />)}
        </div>
      </div>
    </nav>
  );
}
