output "app_url" {
  description = "The full HTTPS URL of the Festive Countdown app."
  value       = "https://${azurerm_container_app.app.ingress[0].fqdn}"
}
