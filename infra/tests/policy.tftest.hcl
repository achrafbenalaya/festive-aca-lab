mock_provider "azurerm" {}

run "container_app_is_public" {
  command = plan

  variables {
    image = "ghcr.io/example/festive-countdown:v1"
  }

  assert {
    condition     = azurerm_container_app.app.ingress[0].external_enabled
    error_message = "The container app must be publicly accessible."
  }
}

run "container_app_requires_https" {
  command = plan

  variables {
    image = "ghcr.io/example/festive-countdown:v1"
  }

  assert {
    condition     = azurerm_container_app.app.ingress[0].allow_insecure_connections == false
    error_message = "The container app ingress must reject insecure connections."
  }
}

run "container_app_replica_count_is_bounded" {
  command = plan

  variables {
    image = "ghcr.io/example/festive-countdown:v1"
  }

  assert {
    condition = (
      azurerm_container_app.app.template[0].min_replicas == 0 &&
      azurerm_container_app.app.template[0].max_replicas == 2
    )
    error_message = "The container app must allow 0 to 2 replicas."
  }
}

run "container_app_health_probes_use_healthz" {
  command = plan

  variables {
    image = "ghcr.io/example/festive-countdown:v1"
  }

  assert {
    condition = (
      azurerm_container_app.app.template[0].container[0].liveness_probe[0].path == "/healthz" &&
      azurerm_container_app.app.template[0].container[0].readiness_probe[0].path == "/healthz"
    )
    error_message = "Both container app health probes must use /healthz."
  }
}

run "container_app_environment_sends_logs_to_log_analytics" {
  command = plan

  variables {
    image = "ghcr.io/example/festive-countdown:v1"
  }

  assert {
    condition     = azurerm_container_app_environment.main.logs_destination == "log-analytics"
    error_message = "The container app environment logs destination must be log-analytics."
  }
}

run "container_app_image_rejects_latest" {
  command = plan

  variables {
    image = "ghcr.io/example/festive-countdown:latest"
  }

  expect_failures = [var.image]
}
