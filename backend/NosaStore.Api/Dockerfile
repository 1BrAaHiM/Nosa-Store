FROM microsoft.com AS build
WORKDIR /src
COPY ["NosaStore.Api.csproj", "./"]
RUN dotnet restore "NosaStore.Api.csproj"
COPY . .
RUN dotnet publish "NosaStore.Api.csproj" -c Release -o /app/publish

FROM microsoft.com AS final
WORKDIR /app
COPY --from=build /app/publish .
ENV ASPNETCORE_URLS=http://+:10000
EXPOSE 10000
ENTRYPOINT ["dotnet", "NosaStore.Api.dll"]
