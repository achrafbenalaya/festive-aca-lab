# Festive Countdown: parallel agents, one deployment

A small lab for the GitHub Copilot app. One issue, two agents in two worktrees, one validation gate, one app on Azure Container Apps.

```text
ISSUE.md                        the contract both agents share
PROMPTS.md                      every prompt of the demo
app/                            Node.js countdown page, no dependencies
infra/                          Terraform (azurerm 5.x), only the resource group for now
scripts/validate.mjs            the gate, only checks formatting for now
.github/extensions/issue-3d/    canvas that draws the issue in 3D
```

## You need

GitHub Copilot app, Git, GitHub CLI, Node.js 22+, Terraform 1.9+, Azure CLI and an Azure subscription.

## Set up once (PowerShell 7)

```powershell
# 1. Let GitHub CLI push workflow files, and share one Terraform provider between worktrees
gh auth refresh -h github.com -s workflow
New-Item -ItemType Directory -Force "$HOME/.terraform.d/plugin-cache" | Out-Null
[Environment]::SetEnvironmentVariable("TF_PLUGIN_CACHE_DIR", "$HOME/.terraform.d/plugin-cache", "User")
# Close and reopen the terminal and the Copilot app after this

# 2. Publish the repo and create the issue from the contract
gh repo create festive-aca-lab --public --source . --push
gh issue create --title "Ship the Festive Countdown to Azure Container Apps" --body-file ISSUE.md

# 3. Build the image: the "image" workflow pushes it to GitHub Packages
git tag v1.0.0; git push origin v1.0.0
# When it is done: your profile > Packages > festive-countdown > Package settings > Change visibility > Public

# 4. Prepare Azure, in a terminal you keep for deploying.
#    Its own config folder means the agent sessions have no Azure login to use.
$env:AZURE_CONFIG_DIR = "$HOME/.azure-deploy"
az login
#    azurerm 5.x no longer registers resource providers for you
az provider register --namespace Microsoft.App --wait
az provider register --namespace Microsoft.OperationalInsights --wait
$env:ARM_SUBSCRIPTION_ID = az account show --query id -o tsv

# 5. Point Terraform to your image (this file is ignored by Git)
'image = "ghcr.io/<your-user>/festive-countdown:1.0.0"' | Set-Content infra/terraform.tfvars
terraform -chdir=infra init
```

Then open the repo in the GitHub Copilot app and follow `PROMPTS.md`.

## If an agent goes off track

The finished work is on these branches. Merge one and carry on:

| Branch | Contains |
|---|---|
| `checkpoint/a-platform` | Agent A's Terraform |
| `checkpoint/b-validation` | Agent B's tests, script and workflow |
| `checkpoint/combined` | Both merged, all gates green |

## Start again

```powershell
git worktree list                 # remove old ones: git worktree remove <path>
Remove-Item .git/issue-3d.json    # resets the 3D board
```

## Clean up Azure

```powershell
terraform -chdir=infra destroy
```

## What it costs

The app scales to zero, so the first visit after a quiet moment takes a few seconds. Destroy the resource group when you are done.
