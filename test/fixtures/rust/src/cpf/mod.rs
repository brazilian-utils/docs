pub fn is_valid(cpf: &str) -> bool { cpf.len() == 11 }

/// Formats.
pub fn format_cpf(cpf: &str) -> Option<String> {
    let brace = '{';
    Some(cpf.to_string())
}

#[deprecated(note = "use is_valid")]
pub fn validate(cpf: &str) -> bool { is_valid(cpf) }

#[derive(Default)]
pub struct DueOptions<'a> { pub uf: Option<&'a str>, pub days: u8 }

pub struct DueInfo { pub uf: Option<String>, pub days: u8 }

pub fn due(cpf: &str, options: Option<DueOptions>) -> Option<DueInfo> {
    let o = options.unwrap_or_default();
    (!cpf.is_empty()).then(|| DueInfo { uf: o.uf.map(String::from), days: o.days })
}

pub(crate) fn internal() {}
fn private() {}

pub mod nested {
    pub fn deep(x: i32) -> i32 { x }
}
