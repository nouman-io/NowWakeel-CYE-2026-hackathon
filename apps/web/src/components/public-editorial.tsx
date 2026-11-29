import Image from "next/image";
import type { ReactNode } from "react";
import { Navigation, type NavigationLink } from "./navigation";
import styles from "./public-editorial.module.css";

export function PublicEditorial({ title, description, label, image, media, treatment = "standard", links, children }: {
  title: string;
  description: string;
  label?: string;
  image?: string;
  media?: ReactNode;
  treatment?: "standard" | "centered" | "dark" | "dossier";
  links?: readonly NavigationLink[];
  children?: ReactNode;
}) {
  return <section data-public-editorial className={`${styles.page} ${styles[treatment]}`}>
    <div className={styles.wrap}>
      <header className={`${styles.hero} ${image || media ? styles.split : ""}`}>
        <div>
          {label && <p className={styles.label}>{label}</p>}
          <h1>{title}</h1>
          <p className={styles.description}>{description}</p>
          {links && <Navigation label="Related pages" links={links} />}
        </div>
        {media ?? (image && <div className={styles.art}>
          <Image src={`/figma/public-heroes/${image}`} alt="" fill loading="eager"
            sizes={treatment === "dark" ? "(min-width: 896px) 62vw, (max-width: 720px) 92vw, 45vw" : "(max-width: 720px) 92vw, 45vw"} />
        </div>)}
      </header>
      {children && <div className={styles.body}>{children}</div>}
    </div>
  </section>;
}
