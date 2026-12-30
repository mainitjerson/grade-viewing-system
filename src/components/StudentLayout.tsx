import { LayoutGrid } from 'lucide-react'
import Link from 'next/link'
import { Header } from './Header'

export function StudentLayout({
  children,
  studentName,
}: {
  children: React.ReactNode;
  studentName: string;
}) {
  return (
    <>
      <Header studentName={studentName} />
      <div className="student-subnav">
        <div className="subnav-inner">
          <Link href="/" className="subnav-active">
            <LayoutGrid size={16} /> My Dashboard
          </Link>
          {/* <Link href="/admin">
            <SlidersHorizontal size={16} /> Admin View
          </Link> */}
          <span className="subnav-right">
            <span className="live-dot" /> Student portal
          </span>
        </div>
      </div>
      {children}
      <footer className="footer">
        <span>© 2024 Bulacan State University. All rights reserved.</span>
        <span>
          Student Grade Viewing System <span className="footer-dot">·</span> Made for BulSUans
        </span>
      </footer>
    </>
  )
}
