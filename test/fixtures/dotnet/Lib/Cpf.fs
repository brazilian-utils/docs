module Lib.Cpf

open System

let private helper x = x

// let Commented x = x
let IsValid cpf =
    helper cpf <> ""

let Format (cpf: string) : string option =
    Some cpf

[<Obsolete("use IsValid")>]
let Validate cpf = IsValid cpf

let Generate () =
    "00000000000"

let Codes () = [ 1; 2 ]

type DueOptions = { State: string option; Days: int }
type DueInfo = { State: string option; Date: DateTime }

let Due (from: DateTime) (options: DueOptions option) : DueInfo =
    match options with
    | Some o -> { State = o.State; Date = from.AddDays(float o.Days) }
    | None -> { State = None; Date = from }

let constantValue = 42

module Nested =
    let Inner (a: int, b: int) = a + b
