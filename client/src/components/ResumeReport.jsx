const List = ({ title, items }) =>
  items?.length > 0 && (
    <section>
      <h3 className="text-sm font-semibold">{title}</h3>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6">
        {items.map((item, index) => (
          <li key={index}>{item}</li>
        ))}
      </ul>
    </section>
  );

const Tags = ({ title, items }) =>
  items?.length > 0 && (
    <section>
      <h3 className="text-sm font-semibold">{title}</h3>
      <ul className="mt-2 flex flex-wrap gap-2">
        {items.map((item, index) => (
          <li key={index} className="rounded-lg border border-line px-2 py-1 text-sm">
            {item}
          </li>
        ))}
      </ul>
    </section>
  );

const Group = ({ id, title, note, children }) => (
  <div id={id} className="scroll-mt-12 space-y-4 border-t border-line pt-6">
    <div>
      <h2 className="text-base font-semibold">{title}</h2>
      {note && <p className="meta mt-1">{note}</p>}
    </div>
    {children}
  </div>
);

// Jumps within the report, which is long.
const Contents = ({ items }) => (
  <nav aria-label="Report sections" className="sticky top-0 z-10 -mx-1 flex flex-wrap gap-1 border-b border-line bg-surface py-2 xl:-top-8">
    {items.map(([id, label]) => (
      <button
        key={id}
        type="button"
        onClick={() => document.getElementById(id)?.scrollIntoView({ block: "start" })}
        className="btn btn-ghost px-3"
      >
        {label}
      </button>
    ))}
  </nav>
);

const ResumeReport = ({ report }) => (
  <div className="max-w-[72ch] space-y-6">
    <Contents
      items={[
        ["report-score", "Score"],
        ["report-skills", "Skills"],
        ...(report.match ? [["report-match", "Job match"]] : []),
        ["report-advice", "Advice"],
        ...(report.sections.length ? [["report-sections", "Sections"]] : []),
      ]}
    />
    <div id="report-score" className="scroll-mt-12">
      <p className="font-mono text-4xl tabular-nums">
        {report.score}
        <span className="text-base text-muted">/100</span>
      </p>
      <p className="meta mt-1">Estimated ATS score. An AI estimate, not any employer's system.</p>
      {report.verdict && <p className="mt-3 text-sm leading-6">{report.verdict}</p>}

      <dl className="mt-4 space-y-3">
        {report.breakdown.map((item) => (
          <div key={item.area}>
            <dt className="flex justify-between gap-4 text-sm font-medium">
              {item.area}
              <span className="font-mono tabular-nums">
                {item.points}/{item.max}
              </span>
            </dt>
            <dd>
              <progress value={item.points} max={item.max} aria-label={item.area} className="meter" />
              <p className="text-sm text-muted">{item.note}</p>
            </dd>
          </div>
        ))}
      </dl>
    </div>

    <Group id="report-skills" title="Found in your resume">
      <Tags title="Technical skills" items={report.technicalSkills} />
      <Tags title="Soft skills" items={report.softSkills} />
    </Group>

    {report.match && (
      <Group id="report-match" title="Job match" note="Compared with the description you pasted">
        <Tags title="Matching skills" items={report.match.matching} />
        <Tags title="Missing keywords" items={report.match.missing} />
        <List title="Experience gaps" items={report.match.gaps} />
        <List title="How to tailor it" items={report.match.tailoring} />
      </Group>
    )}

    <Group id="report-advice" title="AI recommendations" note="Check each one; add only what is true.">
      <List title="Strengths" items={report.strengths} />
      <List title="Weaknesses" items={report.weaknesses} />
      <List title="Suggestions" items={report.suggestions} />
      <Tags title="Keywords to consider" items={report.missingKeywords} />

      {report.bullets.length > 0 && (
        <section>
          <h3 className="text-sm font-semibold">Stronger bullet points</h3>
          {report.bullets.map((bullet, index) => (
            <div key={index} className="mt-2 space-y-2 rounded-lg border border-line p-3 text-sm leading-6">
              <p className="text-muted">{bullet.before}</p>
              <p className="border-t border-line pt-2">{bullet.after}</p>
            </div>
          ))}
        </section>
      )}

      {report.summary && (
        <section>
          <h3 className="text-sm font-semibold">Suggested summary</h3>
          <p className="mt-2 text-sm leading-6">{report.summary}</p>
        </section>
      )}
    </Group>

    {report.sections.length > 0 && (
      <Group id="report-sections" title="Section by section">
        {report.sections.map((item) => (
          <section key={item.name}>
            <h3 className="text-sm font-semibold">{item.name}</h3>
            <p className="mt-1 text-sm leading-6">{item.feedback}</p>
          </section>
        ))}
      </Group>
    )}
  </div>
);

export default ResumeReport;
