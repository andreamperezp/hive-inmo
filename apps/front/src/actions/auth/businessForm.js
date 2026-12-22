"use server"

import { PROVINCE_OPTIONS } from "@/constants/personForm"

const provinceLabelOf = (value) =>
  PROVINCE_OPTIONS?.find((p) => p.value === value)?.label || value || null

export async function submitBusinessForm(formData) {
  try {
    // Validate form data
    if (!validateFormData(formData)) {
      throw new Error("Por favor, completa todos los campos requeridos.")
    }
    const apiData = {
      roleKey: "empresa",
      email: formData.emailEmpresarial,
      password: formData.contraseña,
      phone: formData.telefonoEmpresarial,
      businessName: formData.nombre,
      representative: formData.representante,
      province: provinceLabelOf(formData.provincia),
      locality: formData.localidad,
      address: formData.direccion,
      industry: "Inmobiliaria",
      brokerName: formData.martilleroNombre?.trim(),
      licenseProvince: provinceLabelOf(formData.matriculaProvincia),
      licenseCity: formData.matriculaCiudad?.trim(),
      licenseCollege: formData.matriculaColegio?.trim(),
      licenseNumber: formData.matriculaNumero?.trim(),
      industrialSectors: Array.isArray(formData.sectoresInteres)
        ? formData.sectoresInteres
        : [],
      linkedinUrl: formData.linkedinUrl || null,
      websiteUrl: formData.sitioWeb || null,
      employeesCount: parseInt(formData.cantidadEmpleados) || null,
      statuteFile: formData.estatuto || null,
      logoFile: formData.logotipo || null,
      bio: formData.descripcion || null,
    }
    // Make API call
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(apiData),
    })
    
    if (!response.ok) {
      const errorData = await response.json()
      const error = new Error('API Error')
      error.response = { status: response.status, data: errorData }
      throw error
    }
    
    const result = await response.json()
    
    return { success: true, message: "Recibimos tu solicitud", data: result }
  } catch (error) {
    console.error("Error submitting business form:", error.message)
    if (error.response?.status === 409) {
      return { success: false, message: "El email ya está en uso" }
    }
    const message = 'Error al crear la cuenta, por favor intentá nuevamente, revisar los campos requeridos'
    return { success: false, message }
  }
}

function validateFormData(formData) {
  // Stage 1 validation
  if (!formData.nombre || !formData.emailEmpresarial || !formData.telefonoEmpresarial || 
      !formData.representante || !formData.contraseña) {
    return false
  }
  
  // Stage 2 validation
  if (!formData.localidad || !formData.provincia || !formData.direccion) {
    return false
  }

  // Martillero responsable
  if (!["martilleroNombre", "matriculaProvincia", "matriculaCiudad", "matriculaColegio", "matriculaNumero"]
      .every((f) => formData[f] && String(formData[f]).trim())) {
    return false
  }
  
  // Stage 3 validation
  if (!formData.representanteAutorizado) {
    return false
  }
  
  return true
}
