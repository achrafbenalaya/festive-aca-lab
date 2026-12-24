# Festive Countdown: how to work here

- `ISSUE.md` is the contract. Use its Terraform names exactly.
- Stay inside the files your task owns. If you need another file, stop and say so.
- Provider is azurerm 5.x. Many examples online are for 3.x or 4.x, so check arguments with `terraform validate`, not from memory.
- In a new worktree, run `terraform -chdir=infra init -backend=false` first.
- Validate with `node scripts/validate.mjs`. Never weaken a test to make it pass.
- Never run `terraform apply` or `terraform destroy`. A human does that.
- When you start or finish an item of the issue, call the `issue_board_update` tool.
- Commit your work on your branch, then finish with 3 bullets: what changed, what you checked, what is left.
