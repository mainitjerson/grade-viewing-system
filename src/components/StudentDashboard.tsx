"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  CircleHelp,
  ClipboardList,
  Clock3,
  FileBarChart2,
  GraduationCap,
  LockKeyhole,
  Users,
} from "lucide-react";
import { StudentLayout } from "@/components/StudentLayout";
import { Badge } from "@/components/Badge";
import { subjects } from "@/lib/subjects-data";

export function StudentDashboard({ studentName }: { studentName: string }) {
  const [subject, setSubject] = useState(Object.keys(subjects)[0]);
  const data = subjects[subject];
  const posted = data.categories.flatMap((c) => c.items).filter((i) => i.posted).length;
  const total = data.categories.flatMap((c) => c.items).length;

  return (
    <StudentLayout studentName={studentName}>
      <main className="dashboard page-wrap">
        <div className="breadcrumb">
          Student Portal <span>/</span> <strong>My Dashboard</strong>
        </div>
        <div className="welcome-row">
          <div>
            <div className="eyebrow">
              <span /> STUDENT DASHBOARD
            </div>
            <h1>
              Good day, {studentName.split(" ")[0]} <span className="wave">✦</span>
            </h1>
            <p>Here&apos;s an overview of your academic performance.</p>
          </div>
          <div className="date-chip">
            <CalendarDays size={16} />
            <span>First Semester, 2024–2025</span>
          </div>
        </div>

        <div className="dashboard-grid">
          <div className="main-column">
            <section className="subject-card">
              <div className="subject-card-top">
                <div>
                  <span className="overline">CURRENT SUBJECT</span>
                  <div className="subject-name-row">
                    <div className="subject-icon">
                      <BookOpen size={20} />
                    </div>
                    <div>
                      <h2>{subject}</h2>
                      <p>
                        {data.code} <span>·</span> General Education
                      </p>
                    </div>
                  </div>
                </div>
                <label className="subject-select">
                  <span className="sr-only">Select subject</span>
                  <select value={subject} onChange={(e) => setSubject(e.target.value)}>
                    {Object.keys(subjects).map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                  <span>Change subject</span>
                  <ChevronDown size={15} />
                </label>
              </div>
              <div className="subject-meta">
                <span>
                  <Users size={15} /> {data.instructor}
                </span>
                <span>
                  <Clock3 size={15} /> {data.schedule}
                </span>
              </div>
            </section>

            <div className="section-heading">
              <div>
                <div className="eyebrow">
                  <span /> YOUR PERFORMANCE
                </div>
                <h2>Grade breakdown</h2>
                <p>A closer look at your scores for this subject.</p>
              </div>
              <span className="updated">
                <span /> Updated Sep 20, 2024
              </span>
            </div>

            <div className="grade-table">
              <div className="table-heading">
                <span>GRADE COMPONENT</span>
                <span>SCORE</span>
                <span>STATUS</span>
              </div>
              {data.categories.map((category, index) => (
                <div className="category" key={category.name}>
                  <div className="category-heading">
                    <div className={`category-icon icon-${index}`}>
                      <ClipboardList size={16} />
                    </div>
                    <div>
                      <strong>{category.name}</strong>
                      <small>{category.weight}</small>
                    </div>
                    <div className="category-average">
                      <small>CATEGORY AVERAGE</small>
                      <strong>{category.average}</strong>
                    </div>
                  </div>
                  {category.items.map((item) => (
                    <div className="grade-row" key={item.name}>
                      <div className="grade-name">
                        <strong>{item.name}</strong>
                        <small>{item.detail}</small>
                      </div>
                      <span className={`score ${!item.posted ? "muted-score" : ""}`}>{item.score}</span>
                      <Badge posted={item.posted} />
                    </div>
                  ))}
                </div>
              ))}
            </div>
            <p className="grade-note">
              <CircleHelp size={15} /> Grades are displayed as they are posted by your instructor.
            </p>
          </div>

          <aside className="side-column">
            <section className="summary-card">
              <div className="summary-top">
                <span className="overline">GRADE SUMMARY</span>
                <span className="summary-icon">
                  <FileBarChart2 size={18} />
                </span>
              </div>
              <p className="summary-label">Current computed grade</p>
              <div className="big-grade">
                {data.grade}
                <span>%</span>
              </div>
              <div className="grade-progress">
                <span style={{ width: `${data.grade}%` }} />
              </div>
              <div className="summary-caption">
                <span>Based on posted scores</span>
                <strong>
                  <CheckCircle2 size={14} /> Passing
                </strong>
              </div>
              <div className="summary-divider" />
              <div className="summary-line">
                <span>Grade equivalent</span>
                <strong>{data.equivalent}</strong>
              </div>
              <div className="summary-line">
                <span>Components posted</span>
                <strong>
                  {posted} <span>/ {total}</span>
                </strong>
              </div>
              <div className="summary-foot">
                <span className="gold-spark">✦</span> Keep up the great work!
              </div>
            </section>

            <section className="info-card">
              <div className="info-icon">
                <GraduationCap size={19} />
              </div>
              <h3>A little reminder</h3>
              <p>Your grades may change as your instructor posts more scores. Check back regularly for updates.</p>
              <div className="info-divider" />
              <span>Questions about a grade?</span>
              <p className="info-last">Please reach out to your subject instructor directly.</p>
            </section>

            <Link href="/settings" className="settings-link">
              <span className="settings-icon">
                <LockKeyhole size={17} />
              </span>
              <span>
                <strong>Account settings</strong>
                <small>Manage your password</small>
              </span>
              <ArrowRight size={16} />
            </Link>
          </aside>
        </div>
      </main>
    </StudentLayout>
  );
}
