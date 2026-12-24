# Prompts for the demo

## 1. Open the issue in 3D

```text
Open the "Issue in 3D" canvas for issue #1.
```

Want to build your own instead? Start from this and iterate:

```text
/create-canvas Show this GitHub issue as a 3D scene with Three.js.
Read the Components and Gates tables from the issue. Draw each component
as an object, each gate as an arch, and colour them by status.
I can click an item to select it. You can call get_board, set_status and focus.
Keep one shared board for all worktrees. Save it in the repository scope.
```

## 2. Session A, platform (New worktree, Autopilot)

```text
You are Agent A. Do the Components part of issue #1.
Only edit infra/main.tf, infra/variables.tf and infra/outputs.tf.
Use the Terraform names from the table exactly.
Done when terraform fmt and terraform validate pass and your work is committed.
```

## 3. Session B, validation (New worktree, Autopilot)

```text
You are Agent B. Do the Gates part of issue #1, not the plan.
Only edit infra/tests/, scripts/validate.mjs and .github/workflows/validate.yml.
Write one policy test for each promise in the "proves" column,
with mock_provider, so they need no Azure login.
The resources are not on your branch, so the policy tests must fail here.
That is expected. Do not create the resources. Commit your work.
```

## 4. Combine (third session, New worktree, Interactive)

```text
Merge the branches <branch-A> and <branch-B> into this one.
Then run node scripts/validate.mjs and show me the result.
If a gate fails, explain why and stop. Do not edit anything.
Update the board with the result.
```

## 5. Break it on purpose

Delete this line in `infra/main.tf`, then run the gate again:

```hcl
logs_destination = "log-analytics"
```

```text
node scripts/validate.mjs
```

`terraform validate` still says Success. The policy test says no.
Put the line back with `git checkout infra/main.tf`.

## 6. Open the pull request

```text
Open a pull request for this branch into main.
Title: Ship the Festive Countdown to Azure Container Apps
Say that it closes #1.
```

## 7. Deploy (you, not the agent)

Use the terminal where you signed in to Azure.

```powershell
git switch main; git pull
terraform -chdir=infra plan -out tfplan
terraform -chdir=infra apply tfplan
terraform -chdir=infra output -raw app_url
```

Then, in the canvas session:

```text
The app is live. Set env and app to live on the board and show the traffic.
```
