locals {
  tags = {
    project    = "festive-tech-calendar"
    managed_by = "terraform"
  }
}

resource "azurerm_resource_group" "main" {
  name     = "rg-${var.name}"
  location = var.location
  tags     = local.tags
}

# The rest of the platform is described in the issue.
