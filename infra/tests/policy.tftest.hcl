mock_provider "azurerm" {}

run "public_ingress" {
  command = plan

  variables {
    image = "example.azurecr.io/festive:v1"
  }

  assert {
    condition     = azurerm_container_app.app.ingress[0].external_enabled
    error_message = "The container app must have public ingress enabled."
  }
}

run "https_only_ingress" {
  command = plan

  variables {
    image = "example.azurecr.io/festive:v1"
  }

  assert {
    condition     = azurerm_container_app.app.ingress[0].allow_insecure_connections == false
    error_message = "The container app must reject insecure ingress connections."
  }
}

run "replica_bounds" {
  command = plan

  variables {
    image = "example.azurecr.io/festive:v1"
  }

  assert {
    condition     = azurerm_container_app.app.template[0].min_replicas == 0 && azurerm_container_app.app.template[0].max_replicas == 2
    error_message = "The container app must allow between zero and two replicas."
  }
}

run "health_probes" {
  command = plan

  variables {
    image = "example.azurecr.io/festive:v1"
  }

  assert {
    condition     = azurerm_container_app.app.template[0].container[0].liveness_probe[0].path == "/healthz" && azurerm_container_app.app.template[0].container[0].readiness_probe[0].path == "/healthz"
    error_message = "Liveness and readiness probes must use /healthz."
  }
}

run "log_analytics_destination" {
  command = plan

  variables {
    image = "example.azurecr.io/festive:v1"
  }

  assert {
    condition     = azurerm_container_app_environment.main.logs_destination == "log-analytics"
    error_message = "The Container Apps environment must send logs to Log Analytics."
  }
}

run "reject_latest_image_tag" {
  command = plan

  variables {
    image = "example.azurecr.io/festive:latest"
  }

  expect_failures = [var.image]
}
