import sql from "../configs/db.js";
import { removeUnusedImages } from "../services/images.js";
import { runStep } from "../services/workflows/execute.js";
import { STEP_TYPES, checkSteps, editableOutput } from "../services/workflows/steps.js";
import { HttpError } from "../utils/http.js";
import { parse, schemas } from "../utils/validate.js";

const MAX_WORKFLOWS = 100;
const MAX_RUNS = 500;

const roomForWorkflow = async (userId) => {
  const [{ count }] = await sql`SELECT COUNT(*) AS count FROM workflows WHERE user_id = ${userId}`;
  if (Number(count) >= MAX_WORKFLOWS) throw new HttpError(409, `You can keep ${MAX_WORKFLOWS} workflows. Delete one first.`);
};

// Every query here is limited to the signed-in person's own rows.

const ownWorkflow = async (req) => {
  const { id } = parse(schemas.id, req.params);
  const [workflow] = await sql`SELECT id, name, steps, updated_at FROM workflows WHERE id = ${id} AND user_id = ${req.userId}`;
  if (!workflow) throw new HttpError(404, "Workflow not found");
  return workflow;
};

const ownRun = async (req) => {
  const { id } = parse(schemas.id, req.params);
  const [run] = await sql`
    SELECT r.id, r.workflow_id, r.input, r.steps, r.created_at, w.name
    FROM workflow_runs r JOIN workflows w ON w.id = r.workflow_id
    WHERE r.id = ${id} AND r.user_id = ${req.userId}
  `;
  if (!run) throw new HttpError(404, "Run not found");
  const rows = await sql`
    SELECT position, status, output, error, edited, started_at, finished_at
    FROM workflow_run_steps WHERE run_id = ${run.id} ORDER BY position
  `;
  return { ...run, steps: run.steps.map((step, index) => ({ ...step, ...rows[index] })) };
};

const positionIn = (run, req) => {
  const position = Number(req.params.position);
  if (!Number.isInteger(position) || !run.steps[position]) throw new HttpError(404, "Step not found");
  return position;
};

export const getStepTypes = (req, res) => res.json({ success: true, types: STEP_TYPES });

export const listWorkflows = async (req, res) => {
  const workflows = await sql`
    SELECT w.id, w.name, w.steps, w.updated_at,
      (SELECT COUNT(*) FROM workflow_runs r WHERE r.workflow_id = w.id) AS runs
    FROM workflows w WHERE w.user_id = ${req.userId} ORDER BY w.updated_at DESC LIMIT 100
  `;
  res.json({ success: true, workflows: workflows.map((item) => ({ ...item, runs: Number(item.runs) })) });
};

export const getWorkflow = async (req, res) => res.json({ success: true, workflow: await ownWorkflow(req) });

export const createWorkflow = async (req, res) => {
  const { name, steps } = parse(schemas.workflow, req.body);
  const checked = checkSteps(steps);
  await roomForWorkflow(req.userId);
  const [workflow] = await sql`
    INSERT INTO workflows (user_id, name, steps) VALUES (${req.userId}, ${name}, ${JSON.stringify(checked)}::jsonb)
    RETURNING id
  `;
  res.json({ success: true, id: Number(workflow.id), message: "Workflow saved" });
};

export const updateWorkflow = async (req, res) => {
  const { id } = await ownWorkflow(req);
  const { name, steps } = parse(schemas.workflow, req.body);
  const checked = checkSteps(steps);
  await sql`
    UPDATE workflows SET name = ${name}, steps = ${JSON.stringify(checked)}::jsonb, updated_at = NOW()
    WHERE id = ${id} AND user_id = ${req.userId}
  `;
  res.json({ success: true, id: Number(id), message: "Workflow saved" });
};

export const duplicateWorkflow = async (req, res) => {
  const source = await ownWorkflow(req);
  await roomForWorkflow(req.userId);
  const [copy] = await sql`
    INSERT INTO workflows (user_id, name, steps)
    VALUES (${req.userId}, ${`${source.name} (copy)`.slice(0, 120)}, ${JSON.stringify(source.steps)}::jsonb)
    RETURNING id
  `;
  res.json({ success: true, id: Number(copy.id), message: "Workflow duplicated" });
};

export const deleteWorkflow = async (req, res) => {
  const { id } = await ownWorkflow(req);
  const images = await sql`
    SELECT s.output->>'url' AS url FROM workflow_run_steps s JOIN workflow_runs r ON r.id = s.run_id
    WHERE r.workflow_id = ${id} AND s.output->>'url' IS NOT NULL
  `;
  await sql`DELETE FROM workflows WHERE id = ${id} AND user_id = ${req.userId}`;
  await removeUnusedImages(images.map((row) => row.url));
  res.json({ success: true, message: "Workflow deleted" });
};

export const listRuns = async (req, res) => {
  const { id } = await ownWorkflow(req);
  const runs = await sql`
    SELECT r.id, r.input, r.created_at,
      COUNT(*) AS total,
      COUNT(*) FILTER (WHERE s.status = 'done') AS done,
      COUNT(*) FILTER (WHERE s.status = 'failed') AS failed
    FROM workflow_runs r JOIN workflow_run_steps s ON s.run_id = r.id
    WHERE r.workflow_id = ${id} AND r.user_id = ${req.userId}
    GROUP BY r.id ORDER BY r.created_at DESC, r.id DESC LIMIT 50
  `;
  res.json({
    success: true,
    runs: runs.map((run) => ({ ...run, total: Number(run.total), done: Number(run.done), failed: Number(run.failed) })),
  });
};

// The key comes from the page, so a double click or a lost reply starts one run.
export const createRun = async (req, res) => {
  const { id } = await ownWorkflow(req);
  const { input, key } = parse(schemas.run, req.body);
  const [repeat] = await sql`SELECT id FROM workflow_runs WHERE user_id = ${req.userId} AND key = ${key}`;
  if (repeat) return res.json({ success: true, id: Number(repeat.id) });

  const [{ count }] = await sql`SELECT COUNT(*) AS count FROM workflow_runs WHERE user_id = ${req.userId}`;
  if (Number(count) >= MAX_RUNS) throw new HttpError(409, `You can keep ${MAX_RUNS} runs. Delete some first.`);

  const [made] = await sql`
    WITH run AS (
      INSERT INTO workflow_runs (workflow_id, user_id, input, steps, key)
      SELECT id, user_id, ${input}::text, steps, ${key}::text FROM workflows WHERE id = ${id} AND user_id = ${req.userId}
      ON CONFLICT (user_id, key) DO NOTHING
      RETURNING id, steps
    ), made AS (
      INSERT INTO workflow_run_steps (run_id, position)
      SELECT run.id, n FROM run, generate_series(0, jsonb_array_length(run.steps) - 1) AS n
    )
    SELECT id FROM run
  `;
  const [run] = made ? [made] : await sql`SELECT id FROM workflow_runs WHERE user_id = ${req.userId} AND key = ${key}`;
  res.json({ success: true, id: Number(run.id) });
};

export const getRun = async (req, res) => res.json({ success: true, run: await ownRun(req) });

export const deleteRun = async (req, res) => {
  const run = await ownRun(req);
  await sql`DELETE FROM workflow_runs WHERE id = ${run.id} AND user_id = ${req.userId}`;
  await removeUnusedImages(run.steps.map((step) => step.output?.url));
  res.json({ success: true, message: "Run deleted" });
};

export const executeStep = async (req, res) => {
  const run = await ownRun(req);
  const position = positionIn(run, req);
  const step = run.steps[position];

  const finished = run.steps.slice(0, position).filter((item) => item.status === "done");
  const source = finished.find((item) => item.id === step.from)?.output;
  if (step.type === "export") {
    if (!finished.length) throw new HttpError(400, "Run at least one step before exporting.");
  } else if (step.from !== "input" && !source) {
    const needed = run.steps.findIndex((item) => item.id === step.from) + 1;
    throw new HttpError(400, `Run step ${needed} first.`);
  }

  // Claimed in one statement, so two clicks can't run the same step together.
  const [claimed] = await sql`
    UPDATE workflow_run_steps SET status = 'running', error = NULL, started_at = NOW(), finished_at = NULL
    WHERE run_id = ${run.id} AND position = ${position}
      AND (status <> 'running' OR started_at < NOW() - INTERVAL '5 minutes')
    RETURNING position
  `;
  if (!claimed) throw new HttpError(409, "That step is already running.");

  try {
    const output = await runStep(step, { input: run.input, source, finished, userId: req.userId });
    await sql`
      UPDATE workflow_run_steps SET status = 'done', output = ${JSON.stringify(output)}::jsonb, edited = FALSE, finished_at = NOW()
      WHERE run_id = ${run.id} AND position = ${position}
    `;
    // A redrawn image replaces the old one.
    if (step.output?.url) await removeUnusedImages([step.output.url]);
    res.json({ success: true, output });
  } catch (error) {
    // An earlier result is kept, so a failed retry doesn't lose it.
    await sql`
      UPDATE workflow_run_steps SET status = 'failed',
        error = ${error instanceof HttpError ? error.message : "Something went wrong. Please try again."}, finished_at = NOW()
      WHERE run_id = ${run.id} AND position = ${position}
    `;
    throw error;
  }
};

export const editStep = async (req, res) => {
  const run = await ownRun(req);
  const position = positionIn(run, req);
  const step = run.steps[position];
  if (!step.output || step.status === "running") throw new HttpError(400, "There's nothing to edit yet.");
  if (!editableOutput[step.type]) throw new HttpError(400, "This result can't be edited. Run the step again instead.");

  const changes = parse(editableOutput[step.type], req.body?.output);
  const output = { ...step.output, ...changes };
  await sql`
    UPDATE workflow_run_steps SET output = ${JSON.stringify(output)}::jsonb, edited = TRUE, status = 'done', error = NULL
    WHERE run_id = ${run.id} AND position = ${position}
  `;
  res.json({ success: true, output, message: "Changes saved" });
};
