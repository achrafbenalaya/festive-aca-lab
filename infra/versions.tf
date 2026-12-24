terraform {
  required_version = ">= 1.9"

  required_providers {
    azurerm = {
      source  = "hashicorp/azurerm"
      version = "~> 5.16"
    }
  }
}

provider "azurerm" {
  features {
    # So a lab can be destroyed and created again with the same names.
    log_analytics_workspace {
      permanently_delete_on_destroy = true
    }
  }
}
