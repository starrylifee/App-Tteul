import type { Metadata } from "next";
import Link from "next/link";
import { TermsContent } from "@/components/PolicyContent";
import styles from "../policies/[slug]/[kind]/policy.module.css";

export const metadata: Metadata = {
  title: "앱뜰 공통 이용약관",
  description: "앱뜰이 운영하는 교육용 앱의 공통 이용약관 원문입니다.",
};

export default function CommonTermsPage() {
  return (
    <main lang="ko" className={styles.page}>
      <article className={styles.document}>
        <nav className={styles.navigation} aria-label="관련 사이트">
          <Link href="/">앱뜰</Link>
        </nav>
        <h1>앱뜰 공통 이용약관</h1>
        <div className={styles.common}><TermsContent /></div>
      </article>
    </main>
  );
}
