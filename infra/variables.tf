variable "name" {
  description = "Short name used in every resource name."
  type        = string
  default     = "festive"
}

variable "location" {
  description = "Azure region."
  type        = string
  default     = "francecentral"
}

variable "image" {
  description = "Container image for the Festive Countdown app."
  type        = string

  validation {
    condition     = !can(regex(":latest($|@)", var.image))
    error_message = "The image must not use the latest tag."
  }
}
