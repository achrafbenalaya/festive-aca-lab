# Ship the Festive Countdown to Azure Container Apps

The app works on a laptop. We want it on Azure before the new year, with a validation gate that is stricter than "the formatting looks fine".

Two people (or agents) can work on this at the same time. They only share the names in the first table.

## Components

| id | component | terraform name | needs | owner | done when |
|---|---|---|---|---|---|
| rg | Resource group | azurerm_resource_group.main | - | done | Already on main |
| logs | Log Analytics | azurerm_log_analytics_workspace.main | rg | A | SKU PerGB2018, 30 days retention |
| env | Container Apps environment | azurerm_container_app_environment.main | logs | A | Sends its logs to the workspace above, uses the Consumption workload profile |
| app | Festive Countdown | azurerm_container_app.app | env | A | Public, HTTPS only, port 8080, 0 to 2 replicas, liveness and readiness probes on /healthz |

Inputs: `image` (string, no default, must reject the `latest` tag). Output: `app_url` (the full https URL). Every resource carries `local.tags`.

## Gates

| id | gate | command | owner | proves |
|---|---|---|---|---|
| fmt | Format | terraform fmt -check | B | The code is readable |
| validate | Validate | terraform validate | B | Every argument exists in this provider version |
| test | Policy tests | terraform test | B | Public, HTTPS only, 0 to 2 replicas, probes on /healthz, `logs_destination` is `log-analytics`, no latest tag |
| plan | Plan and apply | terraform plan | You | A human has read what will change |

`node scripts/validate.mjs` runs the first three in order, stops at the first failure, and needs no Azure login. The pull request workflow runs the same script.

## Who touches what

- **Agent A, platform:** `infra/main.tf`, `infra/variables.tf`, `infra/outputs.tf`
- **Agent B, validation:** `infra/tests/`, `scripts/validate.mjs`, `.github/workflows/validate.yml`
- **You:** review, merge, plan, apply
