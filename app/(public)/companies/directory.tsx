import Link from "next/link";
import styles from "./directory.module.css";
export default function Directory({children}:{children:React.ReactNode}) {
  return <main className={styles.directory}>
    <nav><Link href="/">Home</Link> / <Link href="/companies">Companies</Link></nav>
    {children}
  </main>;
}
