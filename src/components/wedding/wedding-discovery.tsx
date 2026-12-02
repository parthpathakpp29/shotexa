import Link from "next/link";
import styles from "./wedding.module.css";
export function WeddingDiscovery() {
  return <section className={styles.discovery} aria-label="Discover Wedding Studio">
    <span className={styles.kicker}>NEW / WEDDING STUDIO</span>
    <h2>Something lovely for your big day.</h2>
    <p>Original Indian wedding invitations and welcome boards. Personalise in Hindi or English, then download an image or print-size PDF. Free, private and without a watermark.</p>
    <Link href="/wedding-invitation-maker">Explore Wedding Studio</Link>
  </section>;
}

